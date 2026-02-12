import { callLLM } from "../llm";
import { parseModelJson } from "../parsing";
import { guardIntent } from "../safety";
import { validateAstOrThrow } from "../validation";
import { ASTNode, AgentMode, PlannerResult } from "../types";
import { fillTemplate, loadPrompt } from "./prompt";

type PlannerInput = {
  intent: string;
  mode: AgentMode;
  previousAst?: ASTNode | null;
};

const parseAndValidate = (raw: string): ASTNode => {
  const ast = parseModelJson<ASTNode>(raw);
  return validateAstOrThrow(ast);
};

const buildFallbackAst = (intent: string): ASTNode => {
  const summary =
    intent.trim().length > 160
      ? `${intent.trim().slice(0, 157)}...`
      : intent.trim();

  return {
    type: "Layout",
    props: {
      variant: "stack",
      gap: "md",
      padding: "md",
    },
    children: [
      {
        type: "Text",
        props: {
          variant: "title",
          value: "Generated UI (Fallback Plan)",
        },
      },
      {
        type: "Text",
        props: {
          variant: "body",
          tone: "muted",
          value: `Request: ${summary || "No request provided."}`,
        },
      },
      {
        type: "Card",
        props: {
          title: "Planner fallback",
        },
        children: [
          {
            type: "Text",
            props: {
              variant: "caption",
              tone: "muted",
              value:
                "The planner returned malformed JSON multiple times, so a safe fallback AST was used.",
            },
          },
        ],
      },
    ],
  };
};

export const runPlanner = async ({
  intent,
  mode,
  previousAst,
}: PlannerInput): Promise<PlannerResult> => {
  const guard = guardIntent(intent);
  const warnings = [...guard.warnings];
  if (guard.blocked) {
    throw new Error("Prompt injection detected. Please rephrase the request.");
  }

  const template = await loadPrompt("planner.md");
  const prompt = fillTemplate(template, {
    MODE: mode,
    PREVIOUS_AST: JSON.stringify(previousAst ?? null, null, 2),
    INTENT: guard.safeIntent,
  });

  const content = await callLLM({
    messages: [
      {
        role: "system",
        content:
          "You are a deterministic UI planner. Output JSON only and follow the schema strictly.",
      },
      { role: "user", content: prompt },
    ],
    maxTokens: 1600,
    responseMimeType: "application/json",
  });

  let firstParseError: Error | null = null;
  try {
    const ast = parseAndValidate(content);
    return { ast, warnings };
  } catch (firstError) {
    firstParseError = firstError as Error;
    warnings.push("Planner output parse failed, attempting JSON repair.");
  }

  const repaired = await callLLM({
    messages: [
      {
        role: "system",
        content:
          "You fix malformed JSON. Return one valid JSON object only. No markdown.",
      },
      {
        role: "user",
        content: `Fix this into valid JSON without changing intent.\nError: ${
          firstParseError?.message ?? "Unknown parse error"
        }\n\nInput:\n${content}`,
      },
    ],
    maxTokens: 1800,
    responseMimeType: "application/json",
  });

  try {
    const ast = parseAndValidate(repaired);
    warnings.push("Planner output required a JSON repair pass.");
    return { ast, warnings };
  } catch {
    warnings.push("Planner repair pass failed, retrying planner once.");
  }

  const strictRetry = await callLLM({
    messages: [
      {
        role: "system",
        content:
          "You are a deterministic UI planner. Return one valid JSON object only. No markdown, no comments, no extra text.",
      },
      { role: "user", content: prompt },
    ],
    maxTokens: 1600,
    responseMimeType: "application/json",
  });

  try {
    const ast = parseAndValidate(strictRetry);
    warnings.push("Planner succeeded on strict retry.");
    return { ast, warnings };
  } catch (strictError) {
    const strictRepair = await callLLM({
      messages: [
        {
          role: "system",
          content:
            "You fix malformed JSON. Return one valid JSON object only. No markdown.",
        },
        {
          role: "user",
          content: `Fix this into valid JSON without changing intent.\nError: ${
            (strictError as Error).message
          }\n\nInput:\n${strictRetry}`,
        },
      ],
      maxTokens: 1800,
      responseMimeType: "application/json",
    });

    try {
      const ast = parseAndValidate(strictRepair);
      warnings.push("Planner succeeded after strict retry repair.");
      return { ast, warnings };
    } catch {
      warnings.push("Planner failed all JSON parsing attempts; used fallback AST.");
      return { ast: buildFallbackAst(guard.safeIntent), warnings };
    }
  }
};

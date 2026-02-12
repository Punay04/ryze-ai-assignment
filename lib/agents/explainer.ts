import { callLLM } from "../llm";
import { diffAst } from "../diff";
import { ASTNode, ExplainerResult } from "../types";
import { fillTemplate, loadPrompt } from "./prompt";

type ExplainerInput = {
  previousAst: ASTNode | null;
  newAst: ASTNode;
  intent: string;
};

const buildDeterministicExplanation = (
  previousAst: ASTNode | null,
  newAst: ASTNode,
  intent: string,
): string => {
  const diff = diffAst(previousAst, newAst);
  if (diff.entries.length === 0) {
    return `No structural changes were required. Intent preserved: ${intent}`;
  }

  const lines = [
    `Intent: ${intent}`,
    `Changes: ${diff.changeCount}`,
  ];

  diff.entries.slice(0, 8).forEach((entry) => {
    lines.push(`${entry.kind.toUpperCase()}: ${entry.path} -> ${entry.summary}`);
  });

  if (diff.entries.length > 8) {
    lines.push(`Additional changes: ${diff.entries.length - 8}`);
  }

  return lines.join("\n");
};

export const runExplainer = async ({
  previousAst,
  newAst,
  intent,
}: ExplainerInput): Promise<ExplainerResult> => {
  const useLLM = process.env.USE_LLM_EXPLAINER === "true";

  if (!useLLM) {
    return { explanation: buildDeterministicExplanation(previousAst, newAst, intent) };
  }

  const template = await loadPrompt("explainer.md");
  const prompt = fillTemplate(template, {
    PREVIOUS_AST: JSON.stringify(previousAst ?? null, null, 2),
    NEW_AST: JSON.stringify(newAst, null, 2),
    INTENT: intent,
  });

  const content = await callLLM({
    messages: [
      {
        role: "system",
        content:
          "You are a deterministic UI explainer. Be concise and factual.",
      },
      { role: "user", content: prompt },
    ],
    maxTokens: 800,
  });

  return { explanation: content.trim() };
};

import { callLLM } from "../llm";
import { generateReactCode } from "../generator";
import { validateAstOrThrow } from "../validation";
import { ASTNode, GeneratorResult } from "../types";
import { fillTemplate, loadPrompt } from "./prompt";

type GeneratorInput = {
  ast: ASTNode;
};

export const runGenerator = async ({ ast }: GeneratorInput): Promise<GeneratorResult> => {
  const useLLM = process.env.USE_LLM_GENERATOR === "true";
  validateAstOrThrow(ast);

  if (!useLLM) {
    return { code: generateReactCode(ast) };
  }

  const template = await loadPrompt("generator.md");
  const prompt = fillTemplate(template, {
    AST: JSON.stringify(ast, null, 2),
  });

  const content = await callLLM({
    messages: [
      {
        role: "system",
        content:
          "You are a deterministic code generator. Output TypeScript React code only.",
      },
      { role: "user", content: prompt },
    ],
    maxTokens: 1800,
  });

  const trimmed = content.trim();
  if (/<[a-z]/.test(trimmed)) {
    throw new Error("Generated code contains disallowed HTML tags.");
  }
  if (/className=|style=/.test(trimmed)) {
    throw new Error("Generated code contains disallowed props.");
  }
  return { code: trimmed };
};

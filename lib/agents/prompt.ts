import { readFile } from "fs/promises";
import path from "path";

const cache = new Map<string, string>();

export const loadPrompt = async (name: string): Promise<string> => {
  if (cache.has(name)) return cache.get(name) as string;
  const filePath = path.join(process.cwd(), "lib", "prompts", name);
  const content = await readFile(filePath, "utf8");
  cache.set(name, content);
  return content;
};

export const fillTemplate = (
  template: string,
  variables: Record<string, string>,
): string => {
  let output = template;
  for (const [key, value] of Object.entries(variables)) {
    output = output.replaceAll(`{{${key}}}`, value);
  }
  return output;
};

import { ASTNode } from "./types";

export type VersionEntry = {
  id: string;
  label: string;
  timestamp: string;
  ast: ASTNode;
  code: string;
  explanation: string;
};

export const createVersionEntry = (input: {
  label: string;
  ast: ASTNode;
  code: string;
  explanation: string;
  index: number;
}): VersionEntry => {
  const timestamp = new Date().toISOString();
  return {
    id: `v${input.index}`,
    label: input.label,
    timestamp,
    ast: input.ast,
    code: input.code,
    explanation: input.explanation,
  };
};

export const addVersion = (
  history: VersionEntry[],
  entry: VersionEntry,
): VersionEntry[] => {
  return [entry, ...history];
};

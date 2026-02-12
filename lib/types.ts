export const ALLOWED_COMPONENTS = [
  "Button",
  "Card",
  "Input",
  "Modal",
  "Navbar",
  "Sidebar",
  "Table",
  "Layout",
  "Text",
  "Avatar",
  "Icon",
  "Form",
  "FormField",
  "Chart",
] as const;

export type ComponentType = (typeof ALLOWED_COMPONENTS)[number];

export type ASTNode = {
  type: ComponentType;
  props?: Record<string, unknown>;
  children?: ASTNode[];
};

export type PlannerResult = {
  ast: ASTNode;
  warnings: string[];
};

export type GeneratorResult = {
  code: string;
};

export type ExplainerResult = {
  explanation: string;
};

export type DiffEntry = {
  path: string;
  kind: "added" | "removed" | "changed";
  summary: string;
};

export type DiffSummary = {
  entries: DiffEntry[];
  changeCount: number;
  majorChange: boolean;
};

export type AgentResponse = {
  ast: ASTNode;
  code: string;
  explanation: string;
  diff: DiffSummary;
  warnings: string[];
};

export type AgentMode = "generate" | "modify" | "regenerate";

export type AgentRequest = {
  intent: string;
  mode: AgentMode;
  previousAst?: ASTNode | null;
};

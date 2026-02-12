import { ALLOWED_COMPONENTS, ASTNode, ComponentType } from "./types";

type ValidationResult = { ok: true } | { ok: false; error: string };

const MAX_DEPTH = 40;
const MAX_NODES = 1000;
const DISALLOWED_PROPS = ["className", "style", "dangerouslySetInnerHTML"];

const allowed = new Set<string>(ALLOWED_COMPONENTS);

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

const isSerializable = (value: unknown, depth = 0): boolean => {
  if (depth > 20) return false;
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "number" ||
    typeof value === "boolean"
  ) {
    return true;
  }
  if (Array.isArray(value)) {
    return value.every((item) => isSerializable(item, depth + 1));
  }
  if (isPlainObject(value)) {
    return Object.values(value).every((item) => isSerializable(item, depth + 1));
  }
  return false;
};

export const validateComponentType = (value: unknown): value is ComponentType => {
  return typeof value === "string" && allowed.has(value);
};

export const validateAst = (node: unknown): ValidationResult => {
  let nodeCount = 0;

  const walk = (current: unknown, depth: number): ValidationResult => {
    if (depth > MAX_DEPTH) {
      return { ok: false, error: "AST exceeds maximum depth." };
    }
    if (!isPlainObject(current)) {
      return { ok: false, error: "AST node must be an object." };
    }

    const typed = current as ASTNode;
    if (!validateComponentType(typed.type)) {
      return { ok: false, error: `Unknown component type: ${String(typed.type)}` };
    }

    if (typed.props !== undefined) {
      if (!isPlainObject(typed.props)) {
        return { ok: false, error: "props must be a plain object." };
      }
      for (const key of Object.keys(typed.props)) {
        if (DISALLOWED_PROPS.includes(key)) {
          return { ok: false, error: `Disallowed prop used: ${key}` };
        }
      }
      if (!isSerializable(typed.props)) {
        return { ok: false, error: "props must be JSON-serializable." };
      }
    }

    if (typed.children !== undefined) {
      if (!Array.isArray(typed.children)) {
        return { ok: false, error: "children must be an array of AST nodes." };
      }
    }

    nodeCount += 1;
    if (nodeCount > MAX_NODES) {
      return { ok: false, error: "AST exceeds maximum node count." };
    }

    if (typed.children) {
      for (let index = 0; index < typed.children.length; index += 1) {
        const child = typed.children[index];
        const result = walk(child, depth + 1);
        if (!result.ok) return result;
      }
    }

    return { ok: true };
  };

  return walk(node, 0);
};

export const validateAstOrThrow = (node: unknown): ASTNode => {
  const result = validateAst(node);
  if (!result.ok) {
    throw new Error(result.error);
  }
  return node as ASTNode;
};

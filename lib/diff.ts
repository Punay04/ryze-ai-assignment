import { ASTNode, DiffEntry, DiffSummary } from "./types";

const isPlainObject = (value: unknown): value is Record<string, unknown> => {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
};

const deepEqual = (a: unknown, b: unknown): boolean => {
  if (a === b) return true;
  if (typeof a !== typeof b) return false;
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, index) => deepEqual(item, b[index]));
  }
  if (isPlainObject(a) && isPlainObject(b)) {
    const aKeys = Object.keys(a);
    const bKeys = Object.keys(b);
    if (aKeys.length !== bKeys.length) return false;
    return aKeys.every((key) => deepEqual(a[key], b[key]));
  }
  return false;
};

const summarizeNode = (node: ASTNode | null): string => {
  if (!node) return "Empty";
  return `${node.type}`;
};

export const diffAst = (prev: ASTNode | null, next: ASTNode | null): DiffSummary => {
  const entries: DiffEntry[] = [];
  let changeCount = 0;
  let nodeCount = 0;

  const walk = (a: ASTNode | null, b: ASTNode | null, path: string) => {
    if (!a && b) {
      entries.push({ path, kind: "added", summary: summarizeNode(b) });
      changeCount += 1;
      return;
    }
    if (a && !b) {
      entries.push({ path, kind: "removed", summary: summarizeNode(a) });
      changeCount += 1;
      return;
    }
    if (!a || !b) return;

    nodeCount += 1;

    if (a.type !== b.type) {
      entries.push({
        path,
        kind: "changed",
        summary: `${a.type} → ${b.type}`,
      });
      changeCount += 1;
    } else if (!deepEqual(a.props ?? {}, b.props ?? {})) {
      entries.push({
        path,
        kind: "changed",
        summary: `${a.type} props updated`,
      });
      changeCount += 1;
    }

    const aChildren = a.children ?? [];
    const bChildren = b.children ?? [];
    const max = Math.max(aChildren.length, bChildren.length);
    for (let index = 0; index < max; index += 1) {
      walk(aChildren[index] ?? null, bChildren[index] ?? null, `${path}.${index}`);
    }
  };

  walk(prev, next, "root");

  const changeRatio = nodeCount === 0 ? 0 : changeCount / nodeCount;
  const rootTypeChanged = Boolean(prev && next && prev.type !== next.type);
  const majorChange = changeRatio > 0.45 || rootTypeChanged;

  return {
    entries,
    changeCount,
    majorChange,
  };
};

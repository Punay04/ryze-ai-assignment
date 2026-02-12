import { ASTNode } from "./types";

const stableStringify = (value: unknown): string => {
  if (value === null || typeof value !== "object") {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableStringify(item)).join(",")}]`;
  }
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) =>
    a.localeCompare(b),
  );
  return `{${entries
    .map(([key, val]) => `${JSON.stringify(key)}:${stableStringify(val)}`)
    .join(",")}}`;
};

const formatValue = (value: unknown): string => {
  if (typeof value === "string") return JSON.stringify(value);
  if (typeof value === "number" || typeof value === "boolean") return `{${value}}`;
  if (value === null) return "{null}";
  if (Array.isArray(value) || typeof value === "object") {
    return `{${stableStringify(value)}}`;
  }
  return "{undefined}";
};

const formatProps = (props?: Record<string, unknown>): string => {
  if (!props) return "";
  const keys = Object.keys(props).sort();
  if (keys.length === 0) return "";
  return (
    " " +
    keys
      .map((key) => {
        const value = props[key];
        return `${key}=${formatValue(value)}`;
      })
      .join(" ")
  );
};

const toJsx = (node: ASTNode, depth = 2): string => {
  const indent = "  ".repeat(depth);
  const props = formatProps(node.props);
  const children = node.children ?? [];

  if (children.length === 0) {
    return `${indent}<${node.type}${props} />`;
  }

  const childrenJsx = children.map((child) => toJsx(child, depth + 1)).join("\n");
  return `${indent}<${node.type}${props}>\n${childrenJsx}\n${indent}</${node.type}>`;
};

export const generateReactCode = (ast: ASTNode): string => {
  const body = toJsx(ast, 2);
  return `import {\n  Avatar,\n  Button,\n  Card,\n  Chart,\n  Form,\n  FormField,\n  Icon,\n  Input,\n  Layout,\n  Modal,\n  Navbar,\n  Sidebar,\n  Table,\n  Text,\n} from \"@/components/ui\";\n\nexport default function GeneratedUI() {\n  return (\n${body}\n  );\n}\n`;
};

import type { ReactNode } from "react";
import { ASTNode } from "@/lib/types";
import { validateAst } from "@/lib/validation";
import {
  Avatar,
  Button,
  Card,
  Chart,
  Form,
  FormField,
  Icon,
  Input,
  Layout,
  Modal,
  Navbar,
  Sidebar,
  Table,
  Text,
} from "./ui";

const componentMap = {
  Avatar,
  Button,
  Card,
  Chart,
  Form,
  FormField,
  Icon,
  Input,
  Layout,
  Modal,
  Navbar,
  Sidebar,
  Table,
  Text,
};

type RendererProps = {
  ast: ASTNode | null;
};

const renderNode = (node: ASTNode, path: string): ReactNode => {
  const Component = componentMap[node.type as keyof typeof componentMap];
  if (!Component) return null;
  const children = node.children?.map((child, index) =>
    renderNode(child, `${path}.${index}`),
  );
  return (
    <Component key={path} {...(node.props ?? {})}>
      {children}
    </Component>
  );
};

export const Renderer = ({ ast }: RendererProps) => {
  if (!ast) {
    return <div data-ui="empty">No AST to render.</div>;
  }
  const validation = validateAst(ast);
  if (!validation.ok) {
    return <div data-ui="error">{validation.error}</div>;
  }
  const rendered = renderNode(ast, "root");
  if (rendered === null || rendered === undefined || rendered === false) {
    return (
      <div data-ui="empty">
        Preview is empty for this AST. The root component may render no visible
        output (for example `Modal` with `open: false`).
      </div>
    );
  }
  return <div data-ui="render-root">{rendered}</div>;
};

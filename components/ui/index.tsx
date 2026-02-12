import type { ReactNode } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  XAxis,
} from "recharts";
import { Home, Search, Settings, User, BarChart3, Circle } from "lucide-react";
import { Button as ShadButton } from "@/components/ui/button";
import {
  Card as ShadCard,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input as ShadInput } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table as ShadTable,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Avatar as ShadAvatar,
  AvatarFallback,
  AvatarImage,
} from "@/components/ui/avatar";
import { Label } from "@/components/ui/label";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart";
import { cn } from "@/lib/utils";

type LayoutProps = {
  variant?: "stack" | "row" | "grid-2" | "grid-3" | "center" | "split";
  gap?: "xs" | "sm" | "md" | "lg";
  padding?: "none" | "sm" | "md" | "lg";
  align?: "start" | "center" | "end" | "stretch";
  justify?: "start" | "center" | "end" | "between";
  children?: ReactNode;
};

const GAP_CLASSES: Record<NonNullable<LayoutProps["gap"]>, string> = {
  xs: "gap-2",
  sm: "gap-3",
  md: "gap-4",
  lg: "gap-6",
};

const PADDING_CLASSES: Record<NonNullable<LayoutProps["padding"]>, string> = {
  none: "p-0",
  sm: "p-2",
  md: "p-4",
  lg: "p-6",
};

const ALIGN_CLASSES: Record<NonNullable<LayoutProps["align"]>, string> = {
  start: "items-start",
  center: "items-center",
  end: "items-end",
  stretch: "items-stretch",
};

const JUSTIFY_CLASSES: Record<NonNullable<LayoutProps["justify"]>, string> = {
  start: "justify-start",
  center: "justify-center",
  end: "justify-end",
  between: "justify-between",
};

const VARIANT_CLASSES: Record<NonNullable<LayoutProps["variant"]>, string> = {
  stack: "flex flex-col",
  row: "flex flex-row flex-wrap",
  "grid-2": "grid grid-cols-1 md:grid-cols-2",
  "grid-3": "grid grid-cols-1 md:grid-cols-3",
  center: "flex flex-col items-center justify-center",
  split: "flex flex-col md:flex-row md:items-start md:justify-between",
};

export const Layout = ({
  variant = "stack",
  gap = "md",
  padding = "md",
  align = "stretch",
  justify = "start",
  children,
}: LayoutProps) => {
  return (
    <div
      className={cn(
        VARIANT_CLASSES[variant],
        GAP_CLASSES[gap],
        PADDING_CLASSES[padding],
        ALIGN_CLASSES[align],
        JUSTIFY_CLASSES[justify],
      )}
    >
      {children}
    </div>
  );
};

type TextProps = {
  value?: string;
  variant?: "title" | "subtitle" | "body" | "caption";
  tone?: "default" | "muted" | "accent";
};

const TEXT_VARIANTS: Record<NonNullable<TextProps["variant"]>, string> = {
  title: "text-2xl font-semibold tracking-tight",
  subtitle: "text-lg font-medium",
  body: "text-sm leading-relaxed",
  caption: "text-xs",
};

const TEXT_TONES: Record<NonNullable<TextProps["tone"]>, string> = {
  default: "text-foreground",
  muted: "text-muted-foreground",
  accent: "text-primary",
};

export const Text = ({ value = "", variant = "body", tone = "default" }: TextProps) => {
  const Tag = variant === "title" ? "h1" : variant === "subtitle" ? "h2" : "p";
  return <Tag className={cn(TEXT_VARIANTS[variant], TEXT_TONES[tone])}>{value}</Tag>;
};

type ButtonProps = {
  label?: string;
  variant?: "primary" | "secondary" | "ghost";
  size?: "sm" | "md" | "lg";
};

const BUTTON_VARIANT: Record<NonNullable<ButtonProps["variant"]>, "default" | "secondary" | "ghost"> = {
  primary: "default",
  secondary: "secondary",
  ghost: "ghost",
};

const BUTTON_SIZE: Record<NonNullable<ButtonProps["size"]>, "sm" | "default" | "lg"> = {
  sm: "sm",
  md: "default",
  lg: "lg",
};

export const Button = ({
  label = "Button",
  variant = "primary",
  size = "md",
}: ButtonProps) => {
  return (
    <ShadButton variant={BUTTON_VARIANT[variant]} size={BUTTON_SIZE[size]}>
      {label}
    </ShadButton>
  );
};

type CardProps = {
  title?: string;
  children?: ReactNode;
};

export const Card = ({ title, children }: CardProps) => {
  return (
    <ShadCard>
      {title ? (
        <CardHeader className="pb-2">
          <CardTitle>{title}</CardTitle>
        </CardHeader>
      ) : null}
      <CardContent className={title ? "pt-0" : "pt-6"}>{children}</CardContent>
    </ShadCard>
  );
};

type NavbarProps = {
  title?: string;
  items?: string[];
};

export const Navbar = ({ title, items = [] }: NavbarProps) => {
  return (
    <ShadCard>
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{title || "Navigation"}</CardTitle>
      </CardHeader>
      <CardContent className="flex flex-wrap gap-2 pt-0">
        {items.map((item) => (
          <ShadButton key={item} variant="outline" size="sm">
            {item}
          </ShadButton>
        ))}
      </CardContent>
    </ShadCard>
  );
};

type SidebarProps = {
  title?: string;
  items?: string[];
};

export const Sidebar = ({ title, items = [] }: SidebarProps) => {
  return (
    <ShadCard>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">{title || "Sidebar"}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-2 pt-0">
        {items.map((item) => (
          <div
            key={item}
            className="rounded-md border bg-muted/30 px-3 py-2 text-sm text-muted-foreground"
          >
            {item}
          </div>
        ))}
      </CardContent>
    </ShadCard>
  );
};

type InputProps = {
  label?: string;
  placeholder?: string;
  name?: string;
  type?: "text" | "email" | "password" | "search";
};

export const Input = ({
  label,
  placeholder,
  name,
  type = "text",
}: InputProps) => {
  return (
    <div className="space-y-2">
      {label ? <Label htmlFor={name}>{label}</Label> : null}
      <ShadInput id={name} name={name} placeholder={placeholder} type={type} />
    </div>
  );
};

type FormProps = {
  title?: string;
  children?: ReactNode;
};

export const Form = ({ title, children }: FormProps) => {
  return (
    <ShadCard>
      {title ? (
        <CardHeader className="pb-2">
          <CardTitle>{title}</CardTitle>
        </CardHeader>
      ) : null}
      <CardContent className={cn("space-y-3", title ? "pt-0" : "pt-6")}>{children}</CardContent>
    </ShadCard>
  );
};

type FormFieldProps = {
  label?: string;
  name?: string;
  placeholder?: string;
  type?: "text" | "email" | "password" | "search";
};

export const FormField = ({
  label,
  name,
  placeholder,
  type = "text",
}: FormFieldProps) => {
  return (
    <div className="space-y-2">
      {label ? <Label htmlFor={name}>{label}</Label> : null}
      <ShadInput id={name} name={name} placeholder={placeholder} type={type} />
    </div>
  );
};

type TableProps = {
  columns?: { key: string; label: string }[];
  rows?: Record<string, string | number>[];
};

export const Table = ({ columns = [], rows = [] }: TableProps) => {
  return (
    <div className="rounded-lg border">
      <ShadTable>
        <TableHeader>
          <TableRow>
            {columns.map((column) => (
              <TableHead key={column.key}>{column.label}</TableHead>
            ))}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={String(index)}>
              {columns.map((column) => (
                <TableCell key={column.key}>{String(row[column.key] ?? "")}</TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </ShadTable>
    </div>
  );
};

type ModalProps = {
  title?: string;
  open?: boolean;
  children?: ReactNode;
};

export const Modal = ({ title, open = false, children }: ModalProps) => {
  return (
    <Dialog open={open}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{title || "Modal"}</DialogTitle>
          <DialogDescription>Preview-only modal rendered from AST.</DialogDescription>
        </DialogHeader>
        <div className="space-y-3">{children}</div>
      </DialogContent>
    </Dialog>
  );
};

type AvatarProps = {
  name?: string;
  size?: "sm" | "md" | "lg";
};

const AVATAR_SIZE: Record<NonNullable<AvatarProps["size"]>, string> = {
  sm: "h-8 w-8",
  md: "h-10 w-10",
  lg: "h-14 w-14",
};

const initials = (name: string) =>
  name
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");

export const Avatar = ({ name = "User", size = "md" }: AvatarProps) => {
  return (
    <ShadAvatar className={AVATAR_SIZE[size]}>
      <AvatarImage alt={name} />
      <AvatarFallback>{initials(name)}</AvatarFallback>
    </ShadAvatar>
  );
};

type IconProps = {
  name?: string;
  size?: "sm" | "md" | "lg";
};

const ICON_SIZE: Record<NonNullable<IconProps["size"]>, string> = {
  sm: "h-3.5 w-3.5",
  md: "h-4 w-4",
  lg: "h-5 w-5",
};

const ICON_MAP: Record<string, typeof Circle> = {
  home: Home,
  search: Search,
  settings: Settings,
  user: User,
  chart: BarChart3,
};

export const Icon = ({ name = "icon", size = "md" }: IconProps) => {
  const IconComp = ICON_MAP[name.toLowerCase()] ?? Circle;
  return (
    <span className="inline-flex items-center gap-2 rounded-md border px-2 py-1 text-xs">
      <IconComp className={ICON_SIZE[size]} />
      <span className="capitalize">{name}</span>
    </span>
  );
};

type ChartProps = {
  type?: "bar" | "line" | "pie";
  title?: string;
};

const chartData = [
  { label: "A", value: 24 },
  { label: "B", value: 37 },
  { label: "C", value: 18 },
  { label: "D", value: 29 },
];

export const Chart = ({ type = "bar", title }: ChartProps) => {
  return (
    <ShadCard>
      <CardHeader className="pb-2">
        <CardTitle>{title || "Chart"}</CardTitle>
        <CardDescription className="capitalize">{type} chart</CardDescription>
      </CardHeader>
      <CardContent className="pt-0">
        <ChartContainer
          className="h-[240px] w-full"
          config={{
            value: {
              label: "Value",
              color: "hsl(var(--chart-1))",
            },
          }}
        >
          {type === "line" ? (
            <LineChart data={chartData}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Line dataKey="value" stroke="var(--color-value)" strokeWidth={2} />
            </LineChart>
          ) : type === "pie" ? (
            <PieChart>
              <ChartTooltip content={<ChartTooltipContent />} />
              <Pie data={chartData} dataKey="value" nameKey="label" fill="var(--color-value)" />
            </PieChart>
          ) : (
            <BarChart data={chartData}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="value" fill="var(--color-value)" radius={6} />
            </BarChart>
          )}
        </ChartContainer>
      </CardContent>
    </ShadCard>
  );
};

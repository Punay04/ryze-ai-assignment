"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Renderer } from "@/components/Renderer";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { AgentMode, AgentResponse, ASTNode } from "@/lib/types";
import { addVersion, createVersionEntry, VersionEntry } from "@/lib/versioning";

type ChatMessage = {
  role: "user" | "system";
  content: string;
};

const HISTORY_KEY = "ryze-ui-history";

const formatModeLabel = (mode: AgentMode) => {
  if (mode === "modify") return "Modify";
  if (mode === "regenerate") return "Regenerate";
  return "Generate";
};

export default function Home() {
  const [intent, setIntent] = useState("");
  const [ast, setAst] = useState<ASTNode | null>(null);
  const [draftCode, setDraftCode] = useState("");
  const [explanation, setExplanation] = useState("");
  const [warnings, setWarnings] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<VersionEntry[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [chat, setChat] = useState<ChatMessage[]>([]);
  const lineNumberRef = useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    const raw = localStorage.getItem(HISTORY_KEY);
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as VersionEntry[];
      setHistory(parsed);
      if (parsed[0]) {
        setAst(parsed[0].ast);
        setDraftCode(parsed[0].code);
        setExplanation(parsed[0].explanation);
        setSelectedId(parsed[0].id);
      }
    } catch {
      localStorage.removeItem(HISTORY_KEY);
    }
  }, []);

  useEffect(() => {
    if (history.length === 0) return;
    localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  }, [history]);

  const latestVersionLabel = useMemo(() => {
    if (!selectedId) return "None";
    const entry = history.find((item) => item.id === selectedId);
    return entry ? `${entry.label} (${entry.id})` : "None";
  }, [history, selectedId]);

  const intentReady = intent.trim().length > 0;
  const lineCount = useMemo(
    () => Math.max(1, draftCode.split("\n").length),
    [draftCode],
  );
  const lineNumbers = useMemo(
    () =>
      Array.from({ length: lineCount }, (_, index) => String(index + 1)).join(
        "\n",
      ),
    [lineCount],
  );

  const runAgent = async (mode: AgentMode) => {
    setLoading(true);
    setError(null);
    setWarnings([]);

    try {
      const response = await fetch("/api/agent", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          intent,
          mode,
          previousAst: ast,
        }),
      });

      const data = (await response.json()) as AgentResponse & { error?: string };
      if (!response.ok) {
        throw new Error(data.error ?? "Request failed.");
      }

      setAst(data.ast);
      setDraftCode(data.code);
      setExplanation(data.explanation);
      setWarnings(data.warnings ?? []);

      const index = history.length + 1;
      const entry = createVersionEntry({
        label: `${formatModeLabel(mode)} #${index}`,
        ast: data.ast,
        code: data.code,
        explanation: data.explanation,
        index,
      });

      setHistory((prev) => addVersion(prev, entry));
      setSelectedId(entry.id);
      setChat((prev) => [
        ...prev,
        { role: "user", content: intent },
        { role: "system", content: data.explanation },
      ]);
      setIntent("");
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  };

  const handleRollback = () => {
    if (!selectedId) return;
    const entry = history.find((item) => item.id === selectedId);
    if (!entry) return;
    setAst(entry.ast);
    setDraftCode(entry.code);
    const note = `Rolled back to ${entry.label}.`;
    setExplanation(note);
    setWarnings([]);
    const index = history.length + 1;
    const rollbackEntry = createVersionEntry({
      label: `Rollback #${index}`,
      ast: entry.ast,
      code: entry.code,
      explanation: note,
      index,
    });
    setHistory((prev) => addVersion(prev, rollbackEntry));
    setSelectedId(rollbackEntry.id);
  };

  return (
    <main className="min-h-screen bg-background px-4 py-4 text-foreground md:px-6 md:py-6">
      <div className="mx-auto max-w-[1800px]">
        <div className="mb-4 flex items-center justify-between rounded-xl border bg-card/80 px-4 py-3 backdrop-blur">
          <div>
            <h1 className="text-lg font-semibold tracking-tight">
              Deterministic UI Generator
            </h1>
            <p className="text-sm text-muted-foreground">
              Planner → Generator → Explainer orchestration
            </p>
          </div>
          <div className="text-xs text-muted-foreground">
            Version: {latestVersionLabel}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 xl:grid-cols-[360px_minmax(0,1fr)_420px]">
          <Card className="flex min-h-[780px] flex-col">
            <CardHeader>
              <CardTitle>Chat & History</CardTitle>
              <CardDescription>Intent, actions, and rollback</CardDescription>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col gap-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">
                  Describe UI
                </label>
                <Textarea
                  className="min-h-[100px]"
                  placeholder="Add details, constraints, and desired changes..."
                  value={intent}
                  onChange={(event) => setIntent(event.target.value)}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <Button
                  onClick={() => runAgent("generate")}
                  disabled={loading || !intentReady}
                >
                  Generate
                </Button>
                <Button
                  variant="secondary"
                  onClick={() => runAgent("modify")}
                  disabled={loading || !ast || !intentReady}
                >
                  Modify
                </Button>
                <Button
                  variant="outline"
                  onClick={() => runAgent("regenerate")}
                  disabled={loading || !intentReady}
                >
                  Regenerate
                </Button>
              </div>

              <Button
                variant="outline"
                onClick={handleRollback}
                disabled={!selectedId}
              >
                Rollback to Selected
              </Button>

              <p className="text-xs text-muted-foreground">
                Status: {loading ? "Running agent..." : "Idle"}
              </p>

              {error ? (
                <div className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </div>
              ) : null}

              {warnings.length ? (
                <div className="space-y-2 rounded-md border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
                  {warnings.map((warning) => (
                    <p key={warning}>{warning}</p>
                  ))}
                </div>
              ) : null}

              <div className="grid min-h-0 flex-1 grid-rows-2 gap-3">
                <div className="min-h-0 rounded-lg border bg-muted/20 p-3">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">Chat</p>
                  <div className="h-[240px] space-y-2 overflow-auto pr-1">
                    {chat.length === 0 ? (
                      <p className="text-xs text-muted-foreground">
                        No conversation yet.
                      </p>
                    ) : (
                      chat.map((entry, index) => (
                        <div
                          key={`${entry.role}-${index}`}
                          className="rounded-md border bg-background px-2 py-1.5 text-xs"
                        >
                          <span className="font-medium">
                            {entry.role === "user" ? "User" : "Agent"}:
                          </span>{" "}
                          {entry.content}
                        </div>
                      ))
                    )}
                  </div>
                </div>

                <div className="min-h-0 rounded-lg border bg-muted/20 p-3">
                  <p className="mb-2 text-xs font-medium text-muted-foreground">
                    Version History
                  </p>
                  <div className="h-[220px] space-y-2 overflow-auto pr-1">
                    {history.length === 0 ? (
                      <p className="text-xs text-muted-foreground">No versions saved.</p>
                    ) : (
                      history.map((entry) => (
                        <button
                          key={entry.id}
                          className={`w-full rounded-md border px-2 py-2 text-left text-xs transition ${
                            selectedId === entry.id
                              ? "border-primary bg-primary/10"
                              : "bg-background hover:bg-muted"
                          }`}
                          onClick={() => {
                            setSelectedId(entry.id);
                            setAst(entry.ast);
                            setDraftCode(entry.code);
                            setExplanation(entry.explanation);
                            setWarnings([]);
                          }}
                          type="button"
                        >
                          <p className="font-medium">{entry.label}</p>
                          <p className="mt-1 text-[11px] text-muted-foreground">
                            {entry.timestamp}
                          </p>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="flex min-h-[780px] flex-col">
            <CardHeader>
              <CardTitle>Generated Code</CardTitle>
              <CardDescription>Editable view of generated component tree</CardDescription>
            </CardHeader>
            <CardContent className="flex min-h-0 flex-1 flex-col gap-3">
              <div className="overflow-hidden rounded-lg border border-[#3c3c3c] bg-[#1e1e1e]">
                <div className="flex items-center justify-between border-b border-[#2d2d2d] bg-[#252526] px-3 py-2">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ff5f56]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#ffbd2e]" />
                    <span className="h-2.5 w-2.5 rounded-full bg-[#27c93f]" />
                  </div>
                  <p className="text-xs text-[#c5c5c5]">generated-ui.tsx</p>
                  <p className="text-[11px] text-[#8e8e8e]">UTF-8</p>
                </div>
                <div className="grid grid-cols-[56px_minmax(0,1fr)]">
                  <pre
                    ref={lineNumberRef}
                    className="h-[560px] overflow-hidden border-r border-[#2d2d2d] bg-[#1e1e1e] px-2 py-3 text-right font-mono text-xs leading-5 text-[#858585]"
                  >
                    {lineNumbers}
                  </pre>
                  <textarea
                    className="h-[560px] w-full resize-none bg-[#1e1e1e] px-3 py-3 font-mono text-xs leading-5 text-[#d4d4d4] outline-none"
                    spellCheck={false}
                    value={draftCode}
                    onChange={(event) => setDraftCode(event.target.value)}
                    onScroll={(event) => {
                      if (lineNumberRef.current) {
                        lineNumberRef.current.scrollTop = event.currentTarget.scrollTop;
                      }
                    }}
                  />
                </div>
              </div>
              <div className="rounded-lg border bg-muted/20 p-3">
                <p className="mb-1 text-xs font-medium text-muted-foreground">
                  Explainer Output
                </p>
                <p className="whitespace-pre-wrap text-xs leading-relaxed">
                  {explanation || "No explanation yet."}
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="flex min-h-[780px] flex-col">
            <CardHeader>
              <CardTitle>Live Preview</CardTitle>
              <CardDescription>Rendered from validated AST only</CardDescription>
            </CardHeader>
            <CardContent className="min-h-0 flex-1">
              <div className="h-full overflow-auto rounded-lg border bg-background p-4">
                {error ? (
                  <div className="mb-3 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {error}
                  </div>
                ) : null}
                <Renderer ast={ast} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}

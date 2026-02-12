import { NextResponse } from "next/server";

export const runtime = "nodejs";
import { runPlanner } from "@/lib/agents/planner";
import { runGenerator } from "@/lib/agents/generator";
import { runExplainer } from "@/lib/agents/explainer";
import { diffAst } from "@/lib/diff";
import { validateAstOrThrow } from "@/lib/validation";
import { AgentMode, AgentResponse, ASTNode } from "@/lib/types";

type Payload = {
  intent?: string;
  mode?: AgentMode;
  previousAst?: ASTNode | null;
};

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Payload;
    const intent = typeof payload.intent === "string" ? payload.intent : "";
    const mode = payload.mode ?? "generate";
    if (!["generate", "modify", "regenerate"].includes(mode)) {
      return NextResponse.json(
        { error: "Invalid mode." },
        { status: 400 },
      );
    }

    if (!intent.trim()) {
      return NextResponse.json(
        { error: "Intent is required." },
        { status: 400 },
      );
    }

    let previousAst = payload.previousAst ?? null;
    if (previousAst) {
      try {
        previousAst = validateAstOrThrow(previousAst);
      } catch (err) {
        return NextResponse.json(
          { error: (err as Error).message },
          { status: 400 },
        );
      }
    }

    if (mode === "modify" && !previousAst) {
      return NextResponse.json(
        { error: "Previous AST required for modify mode." },
        { status: 400 },
      );
    }

    const plannerContext = mode === "regenerate" ? null : previousAst;
    const plannerResult = await runPlanner({
      intent,
      mode,
      previousAst: plannerContext,
    });
    const diff = diffAst(previousAst, plannerResult.ast);

    if (mode === "modify" && diff.majorChange) {
      return NextResponse.json(
        {
          error:
            "Requested modification is too large. Use Regenerate for full rebuild.",
          diff,
        },
        { status: 400 },
      );
    }

    const generatorResult = await runGenerator({ ast: plannerResult.ast });
    const explainerResult = await runExplainer({
      previousAst,
      newAst: plannerResult.ast,
      intent,
    });

    const response: AgentResponse = {
      ast: plannerResult.ast,
      code: generatorResult.code,
      explanation: explainerResult.explanation,
      diff,
      warnings: plannerResult.warnings,
    };

    return NextResponse.json(response);
  } catch (error) {
    return NextResponse.json(
      { error: (error as Error).message ?? "Unknown error" },
      { status: 500 },
    );
  }
}

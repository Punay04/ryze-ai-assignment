# Ryze Deterministic UI Generator

Deterministic, multi-stage AI UI generation system with strict component constraints and versioned iteration. The app converts natural language to a validated JSON AST, generates React code, explains changes, and supports rollback.

## Architecture

Three mandatory stages, each with its own prompt template:

1. Planner
   - Input: user intent + optional previous AST
   - Output: strict JSON AST using only whitelisted components
   - Template: `lib/prompts/planner.md`

2. Generator
   - Input: AST
   - Output: TypeScript React code using only whitelisted components
   - Template: `lib/prompts/generator.md`
   - Default implementation is deterministic codegen; can be switched to LLM with `USE_LLM_GENERATOR=true`.

3. Explainer
   - Input: previous AST + new AST
   - Output: concise explanation of changes
   - Template: `lib/prompts/explainer.md`
   - Default implementation is deterministic diff summary; can be switched to LLM with `USE_LLM_EXPLAINER=true`.

## Safety + Determinism

- Component whitelist enforced in `lib/validation.ts`
- JSON schema validation before render
- Prompt injection guard in `lib/safety.ts`
- Preview renders validated AST only (never raw model output)
- LLM calls use deterministic generation settings (`temperature=0`, `topP=1`)

## AST Schema

```json
{
  "type": "ComponentName",
  "props": { },
  "children": [ ]
}
```

## UI Layout

- Left: chat + version history
- Center: editable code output (preview ignores edits)
- Right: live preview rendered from validated AST

## Running Locally

```bash
npm install
npm run dev
```

## Environment Variables

Create `.env.local` using `.env.example`.

Required:
- `GEMINI_API_KEY`

Optional:
- `GEMINI_BASE_URL` (default `https://generativelanguage.googleapis.com/v1beta`)
- `GEMINI_MODEL` (default `gemini-2.0-flash`)
- `USE_LLM_GENERATOR` (default `false`)
- `USE_LLM_EXPLAINER` (default `false`)

## Project Structure

- `app/page.tsx` — main UI shell
- `app/api/agent/route.ts` — orchestrates planner/generator/explainer
- `components/ui/index.tsx` — fixed component library
- `components/Renderer.tsx` — AST renderer
- `lib/types.ts` — core types and AST schema
- `lib/validation.ts` — runtime AST validation
- `lib/agents/*` — agent stages + prompt loader
- `lib/prompts/*` — prompt templates
- `lib/diff.ts` — AST diffing for incremental updates
- `lib/versioning.ts` — version history

## Notes

- The generated code uses only the whitelisted components.
- Component implementations are fixed and never change at runtime.
- Regenerate is the only mode that allows full rebuilds; Modify enforces incremental updates.

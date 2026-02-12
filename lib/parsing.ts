export const extractJson = (raw: string): string => {
  const first = raw.indexOf("{");
  const last = raw.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) {
    throw new Error("No JSON object found in planner output.");
  }
  return raw.slice(first, last + 1);
};

const stripCodeFences = (raw: string): string => {
  const trimmed = raw.trim();
  if (!trimmed.startsWith("```")) return trimmed;

  const lines = trimmed.split("\n");
  if (lines.length < 3) return trimmed;

  const firstLine = lines[0].trim();
  const lastLine = lines[lines.length - 1].trim();
  if (!firstLine.startsWith("```") || lastLine !== "```") {
    return trimmed;
  }

  return lines.slice(1, -1).join("\n").trim();
};

export const safeJsonParse = <T>(raw: string): T => {
  try {
    return JSON.parse(raw) as T;
  } catch (error) {
    throw new Error(`Invalid JSON output: ${(error as Error).message}`);
  }
};

const extractBalancedJsonObjects = (raw: string): string[] => {
  const results: string[] = [];
  let inString = false;
  let escaping = false;
  let depth = 0;
  let start = -1;

  for (let index = 0; index < raw.length; index += 1) {
    const char = raw[index];

    if (inString) {
      if (escaping) {
        escaping = false;
        continue;
      }
      if (char === "\\") {
        escaping = true;
        continue;
      }
      if (char === '"') {
        inString = false;
      }
      continue;
    }

    if (char === '"') {
      inString = true;
      continue;
    }

    if (char === "{") {
      if (depth === 0) start = index;
      depth += 1;
      continue;
    }

    if (char === "}") {
      if (depth === 0) continue;
      depth -= 1;
      if (depth === 0 && start !== -1) {
        results.push(raw.slice(start, index + 1));
        start = -1;
      }
    }
  }

  return results;
};

export const parseModelJson = <T>(raw: string): T => {
  const withoutFences = stripCodeFences(raw);
  const candidates: string[] = [];
  const seen = new Set<string>();

  const pushCandidate = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    candidates.push(trimmed);
  };

  pushCandidate(withoutFences);

  try {
    pushCandidate(extractJson(withoutFences));
  } catch {
    // no-op
  }

  for (const jsonObject of extractBalancedJsonObjects(withoutFences)) {
    pushCandidate(jsonObject);
  }

  let lastError: Error | null = null;
  for (const candidate of candidates) {
    try {
      return safeJsonParse<T>(candidate);
    } catch (error) {
      lastError = error as Error;
    }
  }

  if (lastError) {
    throw lastError;
  }

  throw new Error("No JSON candidate found in model output.");
};

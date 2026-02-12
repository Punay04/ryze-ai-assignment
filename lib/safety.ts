const BLOCK_PATTERNS: RegExp[] = [
  /ignore (all|previous|prior) instructions/i,
  /system prompt/i,
  /developer message/i,
  /you are chatgpt/i,
  /override/i,
  /jailbreak/i,
  /prompt injection/i,
  /reveal.*prompt/i,
];

const MAX_INTENT_LENGTH = 2000;

export type IntentGuardResult = {
  safeIntent: string;
  warnings: string[];
  blocked: boolean;
};

export const guardIntent = (intent: string): IntentGuardResult => {
  const warnings: string[] = [];
  let blocked = false;

  for (const pattern of BLOCK_PATTERNS) {
    if (pattern.test(intent)) {
      blocked = true;
      warnings.push("Potential prompt injection detected.");
      break;
    }
  }

  const safeIntent = intent.trim().slice(0, MAX_INTENT_LENGTH);

  if (intent.length > MAX_INTENT_LENGTH) {
    warnings.push("Intent truncated for safety.");
  }

  if (safeIntent.length === 0) {
    warnings.push("Empty intent provided.");
  }

  return { safeIntent, warnings, blocked };
};

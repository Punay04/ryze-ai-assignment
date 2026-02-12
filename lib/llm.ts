type LLMMessage = {
  role: "system" | "user" | "assistant";
  content: string;
};

type LLMRequest = {
  messages: LLMMessage[];
  temperature?: number;
  topP?: number;
  seed?: number;
  maxTokens?: number;
  responseMimeType?: "text/plain" | "application/json";
  responseSchema?: Record<string, unknown>;
};

type GeminiContent = {
  role: "user" | "model";
  parts: { text: string }[];
};

const getEnv = (key: string, fallback?: string) => {
  const value = process.env[key];
  return value === undefined ? fallback : value;
};

const toGeminiRole = (role: LLMMessage["role"]): "user" | "model" => {
  if (role === "assistant") return "model";
  return "user";
};

export const callLLM = async ({
  messages,
  temperature = 0,
  topP = 1,
  maxTokens = 1200,
  responseMimeType,
  responseSchema,
}: LLMRequest): Promise<string> => {
  const apiKey = getEnv("GEMINI_API_KEY");
  const baseUrl = getEnv(
    "GEMINI_BASE_URL",
    "https://generativelanguage.googleapis.com/v1beta",
  );
  const model = getEnv("GEMINI_MODEL", "gemini-2.0-flash");

  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set.");
  }

  const systemMessages = messages
    .filter((message) => message.role === "system")
    .map((message) => message.content);

  const conversation: GeminiContent[] = messages
    .filter((message) => message.role !== "system")
    .map((message) => ({
      role: toGeminiRole(message.role),
      parts: [{ text: message.content }],
    }));

  const response = await fetch(
    `${baseUrl}/models/${model}:generateContent?key=${apiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        systemInstruction: systemMessages.length
          ? { parts: [{ text: systemMessages.join("\n\n") }] }
          : undefined,
        contents: conversation,
        generationConfig: {
          temperature,
          topP,
          maxOutputTokens: maxTokens,
          responseMimeType,
          responseSchema,
        },
      }),
    },
  );

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Gemini request failed: ${response.status} ${text}`);
  }

  const payload = (await response.json()) as {
    candidates?: {
      content?: {
        parts?: { text?: string }[];
      };
    }[];
  };

  const parts = payload.candidates?.[0]?.content?.parts ?? [];
  const content = parts
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!content) {
    throw new Error("Gemini returned empty content.");
  }

  return content;
};

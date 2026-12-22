export type AiProviderId = "rapidrouter" | "anthropic" | "google" | "openai";

export type ThinkingPower = "low" | "medium" | "high" | "max";

export type AiModelOption = {
  id: string;
  label: string;
  tag: string;
};

export type AiProviderMeta = {
  label: string;
  baseURL: string;
  keyPlaceholder: string;
  docsUrl: string;
  models: AiModelOption[];
};

export const AI_PROVIDERS: Record<AiProviderId, AiProviderMeta> = {
  rapidrouter: {
    label: "RapidRouter",
    baseURL: "https://rapidrouter.ai/api/v1",
    keyPlaceholder: "rr-...",
    docsUrl: "https://rapidrouter.ai",
    models: [
      {
        id: "google/gemma-4-31b-it:free",
        label: "google/gemma-4-31b-it:free",
        tag: "Free",
      },
      {
        id: "deepseek/deepseek-chat",
        label: "deepseek/deepseek-chat",
        tag: "Best Value",
      },
      {
        id: "google/gemini-2.5-flash",
        label: "google/gemini-2.5-flash",
        tag: "Fast & Cheap",
      },
      {
        id: "openai/gpt-4.1-mini",
        label: "openai/gpt-4.1-mini",
        tag: "Balanced",
      },
      {
        id: "openai/o4-mini",
        label: "openai/o4-mini",
        tag: "Reasoning",
      },
      {
        id: "anthropic/claude-3.5-haiku",
        label: "anthropic/claude-3.5-haiku",
        tag: "Budget Claude",
      },
      {
        id: "anthropic/claude-sonnet-4",
        label: "anthropic/claude-sonnet-4",
        tag: "Best Review",
      },
      {
        id: "qwen/qwen-2.5-coder-32b-instruct",
        label: "qwen/qwen-2.5-coder-32b-instruct",
        tag: "Code Specialist",
      },
    ],
  },
  anthropic: {
    label: "Claude (Anthropic)",
    baseURL: "https://api.anthropic.com/v1",
    keyPlaceholder: "sk-ant-...",
    docsUrl: "https://console.anthropic.com",
    models: [
      {
        id: "claude-3-5-haiku-20241022",
        label: "Claude 3.5 Haiku",
        tag: "Best Value",
      },
      {
        id: "claude-sonnet-4-20250514",
        label: "Claude Sonnet 4",
        tag: "Best Review",
      },
      {
        id: "claude-opus-4-20250514",
        label: "Claude Opus 4",
        tag: "Deepest",
      },
    ],
  },
  google: {
    label: "Gemini (Google)",
    baseURL: "https://generativelanguage.googleapis.com/v1beta/openai",
    keyPlaceholder: "AIza...",
    docsUrl: "https://aistudio.google.com/apikey",
    models: [
      {
        id: "gemini-2.5-flash",
        label: "Gemini 2.5 Flash",
        tag: "Best Value",
      },
      {
        id: "gemini-2.5-flash-lite",
        label: "Gemini 2.5 Flash-Lite",
        tag: "Cheapest",
      },
      {
        id: "gemini-2.5-pro",
        label: "Gemini 2.5 Pro",
        tag: "Deep Review",
      },
    ],
  },
  openai: {
    label: "OpenAI",
    baseURL: "https://api.openai.com/v1",
    keyPlaceholder: "sk-proj-...",
    docsUrl: "https://platform.openai.com/api-keys",
    models: [
      {
        id: "gpt-4.1-mini",
        label: "GPT-4.1 Mini",
        tag: "Best Value",
      },
      {
        id: "gpt-4.1-nano",
        label: "GPT-4.1 Nano",
        tag: "Cheapest",
      },
      {
        id: "gpt-4.1",
        label: "GPT-4.1",
        tag: "Flagship",
      },
      {
        id: "o4-mini",
        label: "o4-mini",
        tag: "Reasoning",
      },
      {
        id: "o3-mini",
        label: "o3-mini",
        tag: "Fast Reasoning",
      },
    ],
  },
};

export const THINKING_POWER_OPTIONS: Array<{
  id: ThinkingPower;
  label: string;
  description: string;
}> = [
  { id: "low", label: "Low", description: "Fastest reviews, minimal tokens" },
  { id: "medium", label: "Medium", description: "Balanced depth and speed" },
  { id: "high", label: "High", description: "Thorough bug & security checks" },
  { id: "max", label: "Max", description: "Deepest reasoning for large PRs" },
];

export type PublicUserAiConfig = {
  provider: AiProviderId;
  model: string;
  thinkingPower: ThinkingPower;
  baseUrl: string | null;
  apiKeyHint: string;
  updatedAt: string;
};

export function isAiProviderId(value: unknown): value is AiProviderId {
  return (
    value === "rapidrouter" ||
    value === "anthropic" ||
    value === "google" ||
    value === "openai"
  );
}

export function isThinkingPower(value: unknown): value is ThinkingPower {
  return (
    value === "low" ||
    value === "medium" ||
    value === "high" ||
    value === "max"
  );
}

export function maskApiKey(key: string): string {
  const trimmed = key.trim();
  if (trimmed.length <= 7) {
    return "••••";
  }
  return `${trimmed.slice(0, 3)}••••${trimmed.slice(-4)}`;
}

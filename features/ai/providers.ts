export type AiProviderId = "rapidrouter";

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
  models: AiModelOption[];
};

export const AI_PROVIDERS: Record<AiProviderId, AiProviderMeta> = {
  rapidrouter: {
    label: "RapidRouter",
    baseURL: "https://rapidrouter.ai/api/v1",
    keyPlaceholder: "rr-...",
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
        tag: "Fast",
      },
      {
        id: "openai/gpt-4.1-mini",
        label: "openai/gpt-4.1-mini",
        tag: "Balanced",
      },
      {
        id: "anthropic/claude-sonnet-4",
        label: "anthropic/claude-sonnet-4",
        tag: "Pro Quality",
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
  return value === "rapidrouter";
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

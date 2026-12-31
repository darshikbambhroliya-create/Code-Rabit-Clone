import { createOpenAI } from "@ai-sdk/openai";
import { generateText } from "ai";
import { env } from "@/env";
import { prisma } from "@/utils/db";
import { decryptApiKey } from "./crypto";
import {
  AI_PROVIDERS,
  isAiProviderId,
  isThinkingPower,
  type AiProviderId,
  type PublicUserAiConfig,
  type ThinkingPower,
} from "./providers";

const DEFAULT_MODEL = "google/gemma-4-31b-it:free";
const DEFAULT_BASE_URL = AI_PROVIDERS.rapidrouter.baseURL;

// Fast, cheap Finder models (same provider & BYOK key) used for Pass 1 on high/max depth
const FAST_FINDER_MODELS: Record<AiProviderId, string> = {
  rapidrouter: "google/gemini-2.5-flash",
  anthropic: "claude-3-5-haiku-20241022",
  google: "gemini-2.5-flash",
  openai: "gpt-4.1-mini",
};

// Models that are already at or below the fast Finder tier (skip switching)
const ALREADY_FAST_MODELS = new Set<string>([
  "google/gemma-4-31b-it:free",
  "google/gemini-2.5-flash",
  "deepseek/deepseek-chat",
  "anthropic/claude-3.5-haiku",
  "claude-3-5-haiku-20241022",
  "gemini-2.5-flash",
  "gemini-2.5-flash-lite",
  "gpt-4.1-mini",
  "gpt-4.1-nano",
]);

export type ResolvedAiModel = {
  model: ReturnType<ReturnType<typeof createOpenAI>["chat"]>;
  finderModel?: ReturnType<ReturnType<typeof createOpenAI>["chat"]>;
  finderModelId?: string;
  label: string;
  modelId: string;
  isByok: boolean;
  thinkingPower: ThinkingPower;
  reasoningEffort?: "low" | "medium" | "high";
};

function isOpenAiReasoningModel(modelId: string) {
  const lower = modelId.toLowerCase();
  return (
    lower.startsWith("o1") ||
    lower.startsWith("o3") ||
    lower.startsWith("o4") ||
    lower.includes("/o1") ||
    lower.includes("/o3") ||
    lower.includes("/o4")
  );
}

function mapReasoningEffort(
  thinkingPower: ThinkingPower
): "low" | "medium" | "high" {
  if (thinkingPower === "max") return "high";
  return thinkingPower;
}

function resolveBaseUrl(provider: AiProviderId) {
  return AI_PROVIDERS[provider].baseURL;
}

export async function getUserAiConfig(
  userId: string
): Promise<PublicUserAiConfig | null> {
  const record = await prisma.userAiConfig.findUnique({
    where: { userId },
    select: {
      provider: true,
      model: true,
      thinkingPower: true,
      baseUrl: true,
      apiKeyHint: true,
      updatedAt: true,
    },
  });

  if (!record) {
    return null;
  }

  return {
    provider: isAiProviderId(record.provider) ? record.provider : "rapidrouter",
    model: record.model,
    thinkingPower: isThinkingPower(record.thinkingPower)
      ? record.thinkingPower
      : "medium",
    baseUrl: record.baseUrl,
    apiKeyHint: record.apiKeyHint,
    updatedAt: record.updatedAt.toISOString(),
  };
}

export async function hasUserByokKey(userId: string): Promise<boolean> {
  const record = await prisma.userAiConfig.findUnique({
    where: { userId },
    select: { id: true },
  });
  return Boolean(record);
}

export async function getUserDecryptedApiKey(
  userId: string
): Promise<string | null> {
  const record = await prisma.userAiConfig.findUnique({
    where: { userId },
    select: { encryptedApiKey: true },
  });
  if (!record) {
    return null;
  }
  return decryptApiKey(record.encryptedApiKey);
}

export async function resolveAiModel(userId?: string): Promise<ResolvedAiModel> {
  if (userId) {
    const record = await prisma.userAiConfig.findUnique({
      where: { userId },
      select: {
        provider: true,
        model: true,
        thinkingPower: true,
        baseUrl: true,
        encryptedApiKey: true,
      },
    });

    if (record) {
      const provider: AiProviderId = isAiProviderId(record.provider)
        ? record.provider
        : "rapidrouter";
      const thinkingPower: ThinkingPower = isThinkingPower(record.thinkingPower)
        ? record.thinkingPower
        : "medium";
      const apiKey = decryptApiKey(record.encryptedApiKey);
      const baseURL = resolveBaseUrl(provider);
      const client = createOpenAI({ apiKey, baseURL });

      const fastFinderId = FAST_FINDER_MODELS[provider];
      const useSeparateFinder =
        (thinkingPower === "high" || thinkingPower === "max") &&
        fastFinderId &&
        fastFinderId !== record.model &&
        !ALREADY_FAST_MODELS.has(record.model);

      return {
        model: client.chat(record.model),
        finderModel: useSeparateFinder ? client.chat(fastFinderId) : undefined,
        finderModelId: useSeparateFinder ? fastFinderId : undefined,
        label: AI_PROVIDERS[provider].label,
        modelId: record.model,
        isByok: true,
        thinkingPower,
        reasoningEffort: isOpenAiReasoningModel(record.model)
          ? mapReasoningEffort(thinkingPower)
          : undefined,
      };
    }
  }

  // Fallback to platform RapidRouter key
  const platformKey = env.RAPIDROUTER_API_KEY;
  if (!platformKey) {
    throw new Error("RAPIDROUTER_API_KEY is missing");
  }

  const platformClient = createOpenAI({
    apiKey: platformKey,
    baseURL: DEFAULT_BASE_URL,
  });

  return {
    model: platformClient.chat(DEFAULT_MODEL),
    label: "RapidRouter (Platform)",
    modelId: DEFAULT_MODEL,
    isByok: false,
    thinkingPower: "medium",
  };
}

export async function testAiConnection(input: {
  provider: AiProviderId;
  model: string;
  apiKey: string;
  baseUrl?: string | null;
}) {
  const baseURL = resolveBaseUrl(input.provider);
  const client = createOpenAI({ apiKey: input.apiKey.trim(), baseURL });

  const { text } = await generateText({
    model: client.chat(input.model.trim()),
    prompt: "Reply with only: ok",
    maxOutputTokens: 16,
  });

  return text.trim() || "ok";
}

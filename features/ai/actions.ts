"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { getServerSession } from "@/features/auth/actions";
import { SIGN_IN_PATH } from "@/features/auth/utils";
import { recordActivity } from "@/features/history/server/log";
import { prisma } from "@/utils/db";
import { encryptApiKey } from "./crypto";
import {
  isAiProviderId,
  isThinkingPower,
  maskApiKey,
  type AiProviderId,
  type PublicUserAiConfig,
  type ThinkingPower,
} from "./providers";
import { getUserDecryptedApiKey, testAiConnection } from "./resolve-model";

type AiConfigInput = {
  provider: AiProviderId;
  model: string;
  thinkingPower: ThinkingPower;
  apiKey?: string;
  baseUrl?: string | null;
};

function validateBaseUrl() {
  return null;
}

export async function testUserAiKeyAction(
  input: AiConfigInput
): Promise<{ ok: true; reply: string } | { ok: false; error: string }> {
  const session = await getServerSession();
  if (!session) {
    redirect(SIGN_IN_PATH);
  }

  if (!isAiProviderId(input.provider)) {
    return { ok: false, error: "Invalid AI provider selected." };
  }

  const model = input.model.trim();
  if (!model) {
    return { ok: false, error: "Please enter a model name." };
  }

  try {
    const baseUrl = validateBaseUrl();
    let apiKey = input.apiKey?.trim() ?? "";

    if (!apiKey) {
      const savedKey = await getUserDecryptedApiKey(session.user.id);
      if (!savedKey) {
        return { ok: false, error: "Please enter an API key to test." };
      }
      apiKey = savedKey;
    }

    const reply = await testAiConnection({
      provider: input.provider,
      model,
      apiKey,
      baseUrl,
    });

    return { ok: true, reply };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Connection test failed.";
    return { ok: false, error: message };
  }
}

export async function saveUserAiConfigAction(
  input: AiConfigInput
): Promise<
  { ok: true; config: PublicUserAiConfig } | { ok: false; error: string }
> {
  const session = await getServerSession();
  if (!session) {
    redirect(SIGN_IN_PATH);
  }

  if (!isAiProviderId(input.provider)) {
    return { ok: false, error: "Invalid AI provider selected." };
  }

  const thinkingPower: ThinkingPower = isThinkingPower(input.thinkingPower)
    ? input.thinkingPower
    : "medium";
  const model = input.model.trim();
  if (!model) {
    return { ok: false, error: "Please enter a model name." };
  }

  try {
    const baseUrl = validateBaseUrl();
    const trimmedKey = input.apiKey?.trim() ?? "";

    const existing = await prisma.userAiConfig.findUnique({
      where: { userId: session.user.id },
      select: { encryptedApiKey: true, apiKeyHint: true },
    });

    if (!trimmedKey && !existing) {
      return { ok: false, error: "Please enter your API key." };
    }

    const encryptedApiKey = trimmedKey
      ? encryptApiKey(trimmedKey)
      : existing!.encryptedApiKey;
    const apiKeyHint = trimmedKey
      ? maskApiKey(trimmedKey)
      : existing!.apiKeyHint;

    const saved = await prisma.userAiConfig.upsert({
      where: { userId: session.user.id },
      create: {
        userId: session.user.id,
        provider: input.provider,
        model,
        thinkingPower,
        baseUrl,
        encryptedApiKey,
        apiKeyHint,
      },
      update: {
        provider: input.provider,
        model,
        thinkingPower,
        baseUrl,
        encryptedApiKey,
        apiKeyHint,
      },
      select: {
        provider: true,
        model: true,
        thinkingPower: true,
        baseUrl: true,
        apiKeyHint: true,
        updatedAt: true,
      },
    });

    await recordActivity({
      userId: session.user.id,
      category: "ai",
      action: "updated",
      status: "success",
      target: `${input.provider} · ${saved.model}`,
      summary: `Saved AI key configuration (thinking power: ${thinkingPower}).`,
    });

    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/history");

    return {
      ok: true,
      config: {
        provider: input.provider,
        model: saved.model,
        thinkingPower,
        baseUrl: saved.baseUrl,
        apiKeyHint: saved.apiKeyHint,
        updatedAt: saved.updatedAt.toISOString(),
      },
    };
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to save AI settings.";
    return { ok: false, error: message };
  }
}

export async function removeUserAiConfigAction(): Promise<
  { ok: true } | { ok: false; error: string }
> {
  const session = await getServerSession();
  if (!session) {
    redirect(SIGN_IN_PATH);
  }

  try {
    await prisma.userAiConfig.deleteMany({
      where: { userId: session.user.id },
    });
    await recordActivity({
      userId: session.user.id,
      category: "ai",
      action: "removed",
      status: "info",
      target: "BYOK key",
      summary: "Removed custom AI API key.",
    });
    revalidatePath("/dashboard/settings");
    revalidatePath("/dashboard/history");
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to remove AI key.",
    };
  }
}

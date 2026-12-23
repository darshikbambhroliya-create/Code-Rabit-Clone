import { createOpenAI } from "@ai-sdk/openai";
import { env } from "@/env";

const apiKey = env.RAPIDROUTER_API_KEY;

if (!apiKey) {
  throw new Error("RAPIDROUTER_API_KEY is missing");
}

export const RapidRouter = createOpenAI({
  apiKey,
  baseURL: "https://rapidrouter.ai/api/v1",
});

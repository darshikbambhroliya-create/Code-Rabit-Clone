import { createOpenAI, openai } from "@ai-sdk/openai";

let apiKey = process.env.RAPIDROUTER_API_KEY;

if (!apiKey) {
  throw new Error("RAPID_ROUTER_API_KEY is missing");
}

export const RapidRouter = createOpenAI({
  apiKey: apiKey,
  baseURL: "https://rapidrouter.ai/api/v1",
});

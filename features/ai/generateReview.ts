import { generateText } from "ai";
import { CodeChunk } from "../review/types/review";
import type { ThinkingPower } from "./providers";
import { resolveAiModel } from "./resolve-model";

// Input passed from the Inngest worker when a PR is reviewed
type reviewInput = {
  userId?: string;
  repoFullName: string;
  title: string;
  chunks: CodeChunk[];
  contextSnippets?: string[];
  repoContextSnippets?: string[];
};

// Instructions that tell the AI *how* to review code and *what format* to return
const SYSTEM_PROMPT = `You are a senior software engineer reviewing a pull request.
Catch real bugs, security risks, broken contracts, and reliability/performance issues. Be concise and avoid noise.

## Rules
- Only review code that changed in "PR diff".
- "Repo context" is unchanged code for reference only. Do NOT report old bugs there unless the PR breaks or worsens them.
- Only report issues clearly supported by the code you can see. Do not guess.
- Check if changed code breaks types, function signatures, exports, or auth checks shown in "Repo context".
- Skip style nitpicks, formatting, and generic advice like "add tests/comments".

## What to Check (in priority order)
1. Correctness & logic bugs
2. Security issues (injection, missing auth, leaked secrets, unvalidated input)
3. Reliability & edge cases (unhandled errors, null checks, race conditions)
4. Performance & scale (N+1 queries, unbounded loops, leaks)
5. High-value maintainability risks (broken contracts, dead code, risky duplication)

## Output Format (strict)
1. Start with 1–2 bold sentences summarizing what changed and overall risk.
2. Only include sections that have real findings. Omit empty sections completely (never write "None" or "N/A").
3. Do NOT add any other # headings inside sections — use bullet points and bold labels only.

### 🚨 Issues
Blocking bugs, security flaws, or breaking changes that must be fixed.

### ⚠️ Suggestions
Non-blocking, high-value improvements.

### ✅ What looks good
1–3 specific strengths (omit if nothing notable).

## How to Write Each Finding
- **\`path/to/file.ts\` (\`symbolOrLine\`):** Short problem title.
  - **Why:** Concrete failure mode or risk (1–2 sentences).
  - **Fix:** Minimal fix (add a short code snippet if helpful).

If the PR is clean, omit both Issues and Suggestions and clearly say it looks good to merge.`;

// Extra instruction added based on the user's "Thinking Power" setting
const DEPTH_RULES: Record<ThinkingPower, string> = {
  low: "Review depth: Fast triage. Report only obvious bugs or security flaws (max 3 findings).",
  medium:
    "Review depth: Balanced. Report real bugs, security risks, and top useful suggestions.",
  high: "Review depth: Thorough. Check edge cases, error handling, async bugs, performance, and cross-file contracts.",
  max: "Review depth: Exhaustive. Trace changed code paths end-to-end against repo context for subtle bugs, auth gaps, and scaling risks. Still no nitpicks.",
};

export async function generateReviewFunction(input: reviewInput) {
  // Step 1: Pick which AI model and API key to use (user's BYOK key or platform default)
  const resolved = await resolveAiModel(input.userId);

  // Step 2: Get the list of unique changed files
  const changedFiles = Array.from(new Set(input.chunks.map((c) => c.filePath)));

  // Step 3: Format the actual PR diff chunks as markdown code blocks
  const diffText = input.chunks
    .map((chunk) => `File: ${chunk.filePath}\n\`\`\`diff\n${chunk.text}\n\`\`\``)
    .join("\n\n---\n\n");

  // Step 4: Combine system prompt with the selected thinking power rule
  const systemPrompt = `${SYSTEM_PROMPT}\n\n${DEPTH_RULES[resolved.thinkingPower]}`;

  // Step 5: Build the user prompt step by step (only include optional sections if present)
  const promptParts = [
    `Repository: ${input.repoFullName}`,
    `PR Title: ${input.title}`,
  ];

  if (changedFiles.length > 0) {
    promptParts.push(
      `## Changed files\n${changedFiles.map((file) => `- ${file}`).join("\n")}`
    );
  }

  if (input.repoContextSnippets && input.repoContextSnippets.length > 0) {
    promptParts.push(
      `## Repo context (unchanged reference code)\n${input.repoContextSnippets.join("\n\n---\n\n")}`
    );
  }

  if (input.contextSnippets && input.contextSnippets.length > 0) {
    promptParts.push(
      `## Extra diff snippets\n${input.contextSnippets.join("\n\n---\n\n")}`
    );
  }

  promptParts.push(`## PR diff\n${diffText}`);
  promptParts.push("Review the PR diff above using the exact output format.");

  // Step 6: Call the AI model and return the generated markdown review
  try {
    const result = await generateText({
      model: resolved.model,
      system: systemPrompt,
      prompt: promptParts.join("\n\n"),
      // Only OpenAI reasoning models (o1/o3/o4) accept reasoningEffort
      ...(resolved.reasoningEffort
        ? {
            providerOptions: {
              openai: { reasoningEffort: resolved.reasoningEffort },
            },
          }
        : {}),
    });

    return result.text;
  } catch (error) {
    // Show a helpful message if the user's own API key failed
    if (resolved.isByok) {
      const message =
        error instanceof Error ? error.message : "Unknown provider error";
      throw new Error(
        `Your ${resolved.label} API key (${resolved.modelId}) failed: ${message}`
      );
    }
    throw error;
  }
}

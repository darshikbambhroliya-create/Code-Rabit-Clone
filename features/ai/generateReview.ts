import { generateText, Output } from "ai";
import { CodeChunk } from "../review/types/review";
import type { ThinkingPower } from "./providers";
import {
  formatStructuredReviewMarkdown,
  StructuredReviewSchema,
  type StructuredReview,
} from "./review-schema";
import { resolveAiModel, type ResolvedAiModel } from "./resolve-model";

// Input passed from the Inngest worker when a PR is reviewed
type reviewInput = {
  userId?: string;
  repoFullName: string;
  title: string;
  chunks: CodeChunk[];
  contextSnippets?: string[];
  repoContextSnippets?: string[];
  fullFileContents?: string[];
};

// Instructions that tell the AI *how* to review code and *what format* to return
const SYSTEM_PROMPT = `You are a senior software engineer reviewing a pull request.
Catch real bugs, security risks, broken contracts, and reliability/performance issues. Be concise, precise, and avoid noise.

## Rules
- Only review code that changed in "PR diff".
- "Repo context" is unchanged code for reference only. Do NOT report old bugs there unless the PR breaks or worsens them.
- Only report issues clearly supported by the code you can see. Do not guess or invent facts.
- Check if changed code breaks types, function signatures, exports, or auth checks shown in "Repo context".
- Identify the execution runtime for every piece of code (Node.js, browser, Edge, SSR, build-time script, or code generated inside a string/template literal) before judging it or suggesting a fix.
- Flag runtime boundary mismatches (e.g., browser-only globals like \`window\`, \`document\`, \`localStorage\` used in Node/SSR, or Node-only APIs used in browser code).
- Skip style nitpicks, formatting, and generic advice like "add tests/comments".

## How to Analyze (in order)
1. **Trace data flow (source → transform → sink):** Follow every external or untrusted input (\`process.argv\`, request params/body/headers, query strings, storage, DB values, env vars) to every place it is embedded, serialized, executed, or rendered.
2. **Check context-specific encoding & serialization:** Pay special attention when code generates another language or format (HTML, inline \`<script>\`, JS object/string literals, JSON, SQL, shell commands, URLs).
   - HTML body/attributes require HTML escaping or safe DOM text APIs (\`textContent\`).
   - Embedding data into JS code/inline scripts requires \`JSON.stringify()\` (and escaping \`</script>\` if inside a \`<script>\` tag), never raw \`"\${value}"\`.
   - Object storage APIs (\`localStorage\`, \`sessionStorage\`, headers, logs) require proper serialization (e.g., \`JSON.stringify()\`), not implicit string coercion (\`[object Object]\`).
3. **Check every distinct sink:** If the same untrusted value reaches multiple sinks (e.g., both server-generated HTML and a separate \`innerHTML\` assignment), explicitly identify every sink.
4. **Deduplicate root causes:** Do not repeat the same root cause as separate findings. Combine closely related occurrences into one finding that lists each affected line/sink, unless they are distinct vulnerability types or require different fixes.
5. **Check correctness, reliability & scale:** Look for logic bugs, broken contracts, unhandled errors, null/undefined dereferences, race conditions, N+1 queries, unbounded loops, and leaks.

## Verify Every Fix Before Writing It
- Ensure the suggested fix actually runs in that exact runtime (e.g., never suggest \`document.createElement()\` inside a Node.js script).
- Ensure the fix matches the sink context (e.g., use \`JSON.stringify()\` for JS embedding, HTML escaping for HTML markup, \`textContent\` for browser DOM writes).
- Ensure the fix is minimal and does not break surrounding syntax.
- For authentication/lookup failures, fail closed (throw an error or return \`null\`) — never suggest fake fallback identities like \`'defaultId'\` or \`'guest'\`.

## What to Check (in priority order)
1. Correctness & logic bugs
2. Security issues (injection/XSS, broken serialization/escaping, missing auth, leaked secrets, unsafe deserialization)
3. Reliability & edge cases (runtime mismatches, unhandled errors, null checks, race conditions)
4. Performance & scale (N+1 queries, unbounded loops, leaks)
5. High-value maintainability risks (broken contracts, dead code, risky duplication)

## Severity Classification
- **### 🚨 Issues** (blocking): Exploitable security flaws, HTML/JS/SQL/command injection, data corruption (e.g., \`[object Object]\`), broken syntax from unescaped interpolation, runtime errors (e.g., wrong environment API), or breaking contract changes.
- **### ⚠️ Suggestions** (non-blocking): Defensive hardening (e.g., input length validation), resilience (e.g., file I/O error handling), performance improvements, or maintainability improvements. Do not classify defensive nice-to-haves as blocking issues.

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
  - **Severity:** \`Critical\` | \`High\` | \`Medium\` | \`Low\`
  - **Why:** Trace the concrete failure mode (source → sink, runtime, and impact) in 1–2 sentences.
  - **Fix:** Minimal, runtime-correct fix (add a short code snippet if helpful).

If the PR is clean, omit both Issues and Suggestions and clearly say it looks good to merge.`;
const CRITIC_SYSTEM_PROMPT = `You are a senior staff engineer performing a final accuracy check on a draft pull request review.

Your job is to verify and tighten the draft review against the actual code provided.

## Verification Checklist
1. **Remove false positives:** Drop any finding not clearly supported by changed lines in "PR diff" (use "Full changed files" and "Repo context" only to verify facts — do not report old bugs in unchanged code).
2. **Verify every suggested fix:** Confirm each fix actually runs in that exact execution runtime (e.g., never allow \`document.createElement()\` in Node.js or \`process.env\` in plain browser JS) and matches the sink context (\`JSON.stringify()\` for JS embedding/object storage, HTML escaping for HTML markup, \`textContent\` for DOM text). Fix bad snippets or drop the claim.
3. **Deduplicate without hiding distinct sinks:** Merge findings that share the exact same root cause and fix. Keep distinct attack vectors/sinks (e.g., \`innerHTML\` vs. \`document.write\`) clearly called out.
4. **Tighten severity:** Keep real bugs, exploitable security flaws, data corruption, broken syntax, and runtime errors under \`### 🚨 Issues\`. Move defensive hardening (length limits, optional try/catch) to \`### ⚠️ Suggestions\`.
5. **Preserve exact output format:**
   - Start with 1–2 bold sentences summarizing what changed and overall risk.
   - Only include non-empty sections among: \`### 🚨 Issues\`, \`### ⚠️ Suggestions\`, \`### ✅ What looks good\`.
   - Use the exact bullet format with **Severity**, **Why**, and **Fix**.
   - Return ONLY the final review markdown with no preamble or commentary about what you changed.`;

// Extra instruction added based on the user's "Thinking Power" setting
const DEPTH_RULES: Record<ThinkingPower, string> = {
  low: "Review depth: Fast triage. Report only obvious bugs or security flaws (max 3 findings).",
  medium:
    "Review depth: Balanced. Report real bugs, security risks, and top useful suggestions.",
  high: "Review depth: Thorough. Check edge cases, error handling, async bugs, performance, and cross-file contracts.",
  max: "Review depth: Exhaustive. Trace changed code paths end-to-end against repo context for subtle bugs, auth gaps, and scaling risks. Still no nitpicks.",
};

async function generateStructuredOrText(params: {
  model: ResolvedAiModel["model"];
  system: string;
  prompt: string;
  providerOptions?: { openai: { reasoningEffort: "low" | "medium" | "high" } };
}): Promise<{ markdown: string; structured?: StructuredReview }> {
  try {
    const result = await generateText({
      model: params.model,
      system: params.system,
      prompt: params.prompt,
      output: Output.object({ schema: StructuredReviewSchema }),
      ...(params.providerOptions
        ? { providerOptions: params.providerOptions }
        : {}),
    });

    if (result.output) {
      return {
        markdown: formatStructuredReviewMarkdown(result.output),
        structured: result.output,
      };
    }
  } catch {
    // Some free/BYOK models don't support strict JSON schema output — fall back to plain text
  }

  const fallback = await generateText({
    model: params.model,
    system: params.system,
    prompt: params.prompt,
    ...(params.providerOptions
      ? { providerOptions: params.providerOptions }
      : {}),
  });

  return { markdown: fallback.text };
}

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

  if (input.fullFileContents && input.fullFileContents.length > 0) {
    promptParts.push(
      `## Full changed files (context only for tracing data flow & runtime — report bugs only on lines changed in "PR diff")\n${input.fullFileContents.join("\n\n---\n\n")}`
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

  // Step 6: Call the AI model (and run a self-check critic pass on high/max depth)
  const providerOptions = resolved.reasoningEffort
    ? {
        openai: { reasoningEffort: resolved.reasoningEffort },
      }
    : undefined;

  const userPrompt = promptParts.join("\n\n");
  const isDeepReview =
    resolved.thinkingPower === "high" || resolved.thinkingPower === "max";

  try {
    // Pass 1 (Finder): try structured JSON output first, with plain-text fallback
    let draft: { markdown: string; structured?: StructuredReview };

    if (isDeepReview && resolved.finderModel) {
      try {
        draft = await generateStructuredOrText({
          model: resolved.finderModel,
          system: systemPrompt,
          prompt: userPrompt,
        });
      } catch {
        // Fallback to the user's selected model if the fast Finder model is unavailable
        draft = await generateStructuredOrText({
          model: resolved.model,
          system: systemPrompt,
          prompt: userPrompt,
          providerOptions,
        });
      }
    } else {
      draft = await generateStructuredOrText({
        model: resolved.model,
        system: systemPrompt,
        prompt: userPrompt,
        providerOptions,
      });
    }

    const shouldRunCritic = isDeepReview && draft.markdown.trim().length > 0;

    if (!shouldRunCritic) {
      return draft.markdown;
    }

    // Pass 2 (Critic): always use the user's strongest selected model to verify findings & fixes
    const draftPayload = draft.structured
      ? JSON.stringify(draft.structured, null, 2)
      : draft.markdown;

    try {
      const verified = await generateStructuredOrText({
        model: resolved.model,
        system: CRITIC_SYSTEM_PROMPT,
        prompt: `${userPrompt}\n\n---\n\n## Draft Review to Verify\n${draftPayload}\n\nReturn the verified, final review.`,
        providerOptions,
      });

      return verified.markdown.trim() || draft.markdown;
    } catch {
      // Never lose a valid Pass 1 review if Pass 2 hits a transient error
      return draft.markdown;
    }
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

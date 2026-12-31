import { z } from "zod";

export const ReviewFindingSchema = z.object({
  file: z.string().describe("Relative file path from the PR diff"),
  line: z
    .number()
    .int()
    .positive()
    .nullable()
    .describe("Approximate line number or null if spanning multiple lines"),
  severity: z.enum(["critical", "high", "medium", "low"]),
  title: z.string().describe("Short, clear problem title"),
  why: z
    .string()
    .describe(
      "Trace the concrete failure mode (source -> sink, runtime, and impact) in 1-2 sentences"
    ),
  fix: z
    .string()
    .describe("Minimal, runtime-correct fix explanation in 1-2 sentences"),
  codeSnippet: z
    .string()
    .nullable()
    .describe("Optional minimal replacement code snippet, without markdown fences"),
  language: z
    .string()
    .nullable()
    .describe("Optional code fence language such as ts, js, html, py, sql"),
});

export const StructuredReviewSchema = z.object({
  summary: z
    .string()
    .describe("1-2 sentences summarizing what changed and overall risk"),
  issues: z
    .array(ReviewFindingSchema)
    .describe(
      "Blocking bugs, security flaws, data corruption, broken syntax, or runtime mismatches"
    ),
  suggestions: z
    .array(ReviewFindingSchema)
    .describe(
      "Non-blocking, high-value improvements such as defensive hardening or resilience"
    ),
  whatLooksGood: z
    .array(z.string())
    .describe("0-3 concrete, specific strengths observed in the diff"),
});

export type ReviewFinding = z.infer<typeof ReviewFindingSchema>;
export type StructuredReview = z.infer<typeof StructuredReviewSchema>;

function capitalize(value: string) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

function stripCodeFences(snippet: string) {
  return snippet
    .trim()
    .replace(/^```[\w-]*\s*\n?/, "")
    .replace(/\n?```$/, "")
    .trim();
}

function formatFinding(finding: ReviewFinding) {
  const location = finding.line ? `line ${finding.line}` : "general";
  const lines = [
    `- **\`${finding.file}\` (\`${location}\`):** ${finding.title}`,
    `  - **Severity:** \`${capitalize(finding.severity)}\``,
    `  - **Why:** ${finding.why}`,
    `  - **Fix:** ${finding.fix}`,
  ];

  if (finding.codeSnippet) {
    const cleanCode = stripCodeFences(finding.codeSnippet);
    if (cleanCode) {
      const lang = finding.language?.trim() || "";
      lines.push("", `\`\`\`${lang}`, cleanCode, `\`\`\``);
    }
  }

  return lines.join("\n");
}

export function formatStructuredReviewMarkdown(review: StructuredReview) {
  const summary = review.summary.trim();
  const sections: string[] = [];

  if (summary) {
    sections.push(`**${summary}**`);
  }

  if (review.issues.length > 0) {
    sections.push(
      `### 🚨 Issues\n${review.issues.map(formatFinding).join("\n\n")}`
    );
  }

  if (review.suggestions.length > 0) {
    sections.push(
      `### ⚠️ Suggestions\n${review.suggestions.map(formatFinding).join("\n\n")}`
    );
  }

  const strengths = review.whatLooksGood
    .map((item) => item.trim())
    .filter(Boolean);

  if (strengths.length > 0) {
    sections.push(
      `### ✅ What looks good\n${strengths.map((item) => `- ${item}`).join("\n")}`
    );
  }

  if (
    review.issues.length === 0 &&
    review.suggestions.length === 0 &&
    strengths.length === 0
  ) {
    sections.push("Looks good to merge.");
  }

  return sections.join("\n\n");
}

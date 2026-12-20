export type ParsedReview = {
  summary: string;
  good: string;
  suggestions: string;
  issues: string;
  hasIssues: boolean;
  hasSuggestions: boolean;
  hasGood: boolean;
  isClean: boolean;
  raw: string;
};

type SectionKey = "summary" | "good" | "suggestions" | "issues";

function classifyHeading(heading: string): SectionKey | null {
  const lower = heading.toLowerCase();

  if (
    lower.includes("issue") ||
    lower.includes("critical") ||
    lower.includes("error") ||
    lower.includes("bug") ||
    lower.includes("security") ||
    lower.includes("🚨")
  ) {
    return "issues";
  }

  if (
    lower.includes("suggestion") ||
    lower.includes("warning") ||
    lower.includes("improve") ||
    lower.includes("⚠")
  ) {
    return "suggestions";
  }

  if (
    lower.includes("what looks good") ||
    lower.includes("looks good") ||
    lower.includes("good") ||
    lower.includes("strength") ||
    lower.includes("✅")
  ) {
    return "good";
  }

  return null;
}

function isEmptySection(content: string) {
  const cleaned = content.trim().toLowerCase();
  if (!cleaned) return true;
  return (
    cleaned === "none" ||
    cleaned === "n/a" ||
    cleaned === "nothing notable" ||
    cleaned === "(skip if nothing notable)" ||
    cleaned === "- none" ||
    cleaned === "no issues found" ||
    cleaned === "no issues found."
  );
}

export function parseReviewComment(comment: string | null): ParsedReview | null {
  if (!comment || !comment.trim()) {
    return null;
  }

  const lines = comment.split("\n");
  const buckets: Record<SectionKey, string[]> = {
    summary: [],
    good: [],
    suggestions: [],
    issues: [],
  };

  let current: SectionKey = "summary";

  for (const line of lines) {
    const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
    if (headingMatch) {
      const matchedSection = classifyHeading(headingMatch[1]);
      if (matchedSection) {
        current = matchedSection;
        continue;
      }
    }
    buckets[current].push(line);
  }

  const summary = buckets.summary.join("\n").trim();
  const goodRaw = buckets.good.join("\n").trim();
  const suggestionsRaw = buckets.suggestions.join("\n").trim();
  const issuesRaw = buckets.issues.join("\n").trim();

  const good = isEmptySection(goodRaw) ? "" : goodRaw;
  const suggestions = isEmptySection(suggestionsRaw) ? "" : suggestionsRaw;
  const issues = isEmptySection(issuesRaw) ? "" : issuesRaw;

  const hasIssues = Boolean(issues);
  const hasSuggestions = Boolean(suggestions);
  const hasGood = Boolean(good);

  const isClean = !hasIssues && !hasSuggestions;

  return {
    summary,
    good,
    suggestions,
    issues,
    hasIssues,
    hasSuggestions,
    hasGood,
    isClean,
    raw: comment,
  };
}

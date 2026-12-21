import { getPineconeIndex } from "@/utils/pinecone";
import { CodeChunk } from "./types/review";

const CONTEXT_RESULT = 10;
const PINECONE_BATCH_SIZE = 96;
const MAX_QUERY_LENGTH = 2000;

export function buildPrNameSpace(repofullname: string, prNumber: number) {
  return `${repofullname.replace("/", "--")}--pr-${prNumber}`;
}

export async function saveChunksToPineCone(
  namespace: string,
  chunks: CodeChunk[]
) {
  if (chunks.length === 0) {
    return;
  }

  const index = getPineconeIndex(namespace);

  for (let start = 0; start < chunks.length; start += PINECONE_BATCH_SIZE) {
    const batch = chunks.slice(start, start + PINECONE_BATCH_SIZE);

    await index.documents.upsert({
      documents: batch.map((chunk) => ({
        _id: chunk.id,
        chunk_text: chunk.text,
        filePath: chunk.filePath,
      })),
    });
  }
}

export async function searchPRcontext(namespace: string, query: string) {
  const trimmedQuery = query.trim().slice(0, MAX_QUERY_LENGTH);

  if (!trimmedQuery) {
    return [];
  }

  const index = getPineconeIndex(namespace);

  try {
    const response = await index.documents.search({
      scoreBy: [
        {
          type: "embed",
          field: "chunk_text",
          query: trimmedQuery,
        },
      ],
      topK: CONTEXT_RESULT,
      includeFields: ["chunk_text", "filePath"],
    });

    const snippets: string[] = [];

    for (const match of response.matches) {
      const chunkText =
        typeof match.chunk_text === "string" ? match.chunk_text : undefined;

      const filePath =
        typeof match.filePath === "string" ? match.filePath : "unknown";

      if (!chunkText) continue;

      snippets.push(`File: ${filePath}\n${chunkText}`);
    }

    return snippets;
  } catch (error) {
    const status =
      error && typeof error === "object" && "status" in error
        ? error.status
        : undefined;

    if (status === 404) return [];

    throw error;
  }
}

export async function deletePrNamespace(namespace: string) {
  const index = getPineconeIndex(namespace);

  try {
    await index.documents.delete({ deleteAll: true });
  } catch (error) {
    const status =
      error && typeof error === "object" && "status" in error
        ? error.status
        : undefined;

    if (status !== 404) {
      throw error;
    }
  }
}

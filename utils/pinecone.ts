import { Pinecone } from "@pinecone-database/pinecone";
import { env } from "@/env";

const globalForPinecone = globalThis as unknown as {
  pinecone: Pinecone | undefined;
};

function createPineconeClient() {
  return new Pinecone({ apiKey: env.PINECONE_API_KEY });
}

export function getPineconeClient() {
  if (!globalForPinecone.pinecone) {
    globalForPinecone.pinecone = createPineconeClient();
  }
  return globalForPinecone.pinecone;
}

export function getPineconeIndex(namespace?: string) {
  const client = getPineconeClient();
  return client.index({ name: env.PINECONE_INDEX, namespace });
}

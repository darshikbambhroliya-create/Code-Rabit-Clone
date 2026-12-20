import { Pinecone } from "@pinecone-database/pinecone";

const globalForPinecone = globalThis as unknown as {
  pinecone: Pinecone | undefined;
};

function createPineconeClient() {
  const apiKey = process.env.PINECONE_API_KEY;
  if (!apiKey) {
    throw new Error("PINECONE_API_KEY is missing");
  }
  return new Pinecone({ apiKey });
}

export function getPineconeClient() {
  if (!globalForPinecone.pinecone) {
    globalForPinecone.pinecone = createPineconeClient();
  }
  return globalForPinecone.pinecone;
}

export function getPineconeIndex(namespace?: string) {
  const indexName = process.env.PINECONE_INDEX;
  if (!indexName) {
    throw new Error("PINECONE_INDEX is missing");
  }
  const client = getPineconeClient();
  return client.index({ name: indexName, namespace });
}

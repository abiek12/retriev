import { Pinecone, type Index } from "@pinecone-database/pinecone";
import type { IVectorStore } from "../types/vector-store.interface";
import type {
  VectorMatch,
  VectorRecord,
  VectorStoreConfig,
} from "../types/vector-store.types";

const MAX_UPSERT_RECORDS = 1000;
const MAX_UPSERT_BYTES = 2_000_000;
const encoder = new TextEncoder();

export class PineconeStore implements IVectorStore {
  private readonly index: Index;

  constructor(config: VectorStoreConfig) {
    const pinecone = new Pinecone({ apiKey: config.apiKey });
    this.index = pinecone.index({ name: config.indexName });
  }

  async upsert(records: VectorRecord[], namespace: string): Promise<void> {
    if (records.length === 0) return;

    if (records.length > MAX_UPSERT_RECORDS) {
      throw new Error(
        `Pinecone upsert exceeds ${MAX_UPSERT_RECORDS} records; reduce the batch size`,
      );
    }

    const payloadBytes = encoder.encode(
      JSON.stringify({ vectors: records, namespace }),
    ).byteLength;
    if (payloadBytes > MAX_UPSERT_BYTES) {
      throw new Error(
        "Pinecone upsert exceeds the request size limit; reduce the batch size",
      );
    }

    await this.index.upsert({ records, namespace });
  }

  async similaritySearch(
    query: number[],
    topK: number,
    namespace: string,
  ): Promise<VectorMatch[]> {
    const response = await this.index.query({
      vector: query,
      topK: topK,
      includeMetadata: true,
      namespace,
    });

    return response.matches.map(({ id, score, metadata }) => ({
      id,
      score,
      metadata,
    }));
  }
}

import type { VectorMatch, VectorRecord } from "./vector-store.types";

export interface IVectorStore {
  upsert(records: VectorRecord[], namespace: string): Promise<void>;
  similaritySearch(
    query: number[],
    topK: number,
    namespace: string,
  ): Promise<VectorMatch[]>;
}

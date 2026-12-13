import type { IVectorStore } from "../types/vector-store.interface";
import type { VectorMatch } from "../types/vector-store.types";

export class MongoVectorStore implements IVectorStore {
  async upsert(): Promise<void> {
    throw new Error("MongoDB vector store is not implemented");
  }

  async similaritySearch(): Promise<VectorMatch[]> {
    throw new Error("MongoDB vector store is not implemented");
  }
}

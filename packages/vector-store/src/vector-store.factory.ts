import type { IVectorStore } from "./types/vector-store.interface";
import type { VectorStoreConfig } from "./types/vector-store.types";
import { VectorStoreProvider } from "./types/vector-store.enum";
import { PineconeStore } from "./providers/pinecone.store";
import { MongoVectorStore } from "./providers/mongodb.store";

export class VectorStoreFactory {
  static create(
    provider: VectorStoreProvider,
    config: VectorStoreConfig,
  ): IVectorStore {
    switch (provider) {
      case VectorStoreProvider.PINECONE:
        return new PineconeStore(config);
      case VectorStoreProvider.MONGODB:
        return new MongoVectorStore();
      default:
        throw new Error("Unsupported vector database");
    }
  }
}

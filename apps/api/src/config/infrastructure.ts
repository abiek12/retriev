import { env } from "./env";
import { CacheFactory } from "@/infrastructure/cache/cache.factory";
import { EmbeddingFactory, EmbeddingProvider } from "@repo/embeddings";
import { createToolRegistry } from "../infrastructure/tools";
import { VectorStoreFactory, VectorStoreProvider } from "@repo/vector-store";
import { CacheProvider } from "@/infrastructure/cache/types/cache.enum";
import { QueueFactory, QueueProviders } from "@/infrastructure/queue";

export const createInfrastructure = () => {
  const embeddingProvider = EmbeddingFactory.create(EmbeddingProvider.OPENAI, {
    apiKey: env.openAiApiKey,
    model: env.embeddingModel,
  });

  const vectorStoreProvider = VectorStoreFactory.create(
    VectorStoreProvider.PINECONE,
    { apiKey: env.pineconeApiKey, indexName: env.pineconeIndex },
  );

  const cacheProvider = CacheFactory.getInstance(CacheProvider.REDIS);

  const toolRegistry = createToolRegistry(
    embeddingProvider,
    vectorStoreProvider,
  );

  const queueProvider = QueueFactory.getInstance(QueueProviders.CLOUDFLARE);

  return {
    embeddingProvider,
    vectorStoreProvider,
    toolRegistry,
    cacheProvider,
    queueProvider,
  };
};

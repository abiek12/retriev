import type { IEmbeddingsProvider } from "@repo/embeddings";
import type { IVectorStore } from "@repo/vector-store";
import { RagSearchTool } from "./rag-search.tool";
import { ToolRegistry } from "./tool.registry";
import { WebSearchTool } from "./web-search.tool";

export const createToolRegistry = (
  embeddingProvider: IEmbeddingsProvider,
  vectorStore: IVectorStore,
  namespace = "",
) => {
  const registry = new ToolRegistry();

  registry.register(
    new RagSearchTool(embeddingProvider, vectorStore, namespace),
  );
  registry.register(new WebSearchTool());

  return registry;
};

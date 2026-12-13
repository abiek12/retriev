import type { IEmbeddingsProvider } from "@repo/embeddings";
import type { IVectorStore } from "@repo/vector-store";
import { ITool } from "./types/tool.interface";

export class RagSearchTool implements ITool<{ query: string }, string[]> {
  readonly name: string = "ragSearch";
  readonly description: string = "Searches indexed knowledge base.";

  constructor(
    private readonly embeddingProvider: IEmbeddingsProvider,
    private readonly vectorStore: IVectorStore,
    private readonly namespace: string = "",
  ) {}

  async execute(args: { query: string }): Promise<string[]> {
    const embeddings = await this.embeddingProvider.embedChunk(args.query);

    const documents = await this.vectorStore.similaritySearch(
      embeddings,
      5,
      this.namespace,
    );

    return documents.flatMap(({ metadata }) =>
      typeof metadata?.text === "string" ? [metadata.text] : [],
    );
  }
}

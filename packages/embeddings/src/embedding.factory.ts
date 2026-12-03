import type {
  EmbeddingConfig,
  IEmbeddingsProvider,
} from "./types/embedding.interface";
import { EmbeddingProvider } from "./types/embedding.enum";
import OpenAIEmbeddingProvider from "./providers/openai-embedding.provider";

export class EmbeddingFactory {
  static create(
    provider: EmbeddingProvider,
    config: EmbeddingConfig,
  ): IEmbeddingsProvider {
    switch (provider) {
      case EmbeddingProvider.OPENAI:
        return new OpenAIEmbeddingProvider(config);

      default:
        throw new Error("Unsupported embedding provider");
    }
  }
}

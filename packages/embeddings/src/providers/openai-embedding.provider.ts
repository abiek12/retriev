import type {
  EmbeddingConfig,
  IEmbeddingsProvider,
} from "../types/embedding.interface";
import OpenAI from "openai";

class OpenAIEmbeddingProvider implements IEmbeddingsProvider {
  private readonly openai: OpenAI;

  constructor(private readonly config: EmbeddingConfig) {
    this.openai = new OpenAI({ apiKey: config.apiKey });
  }

  async embedChunk(text: string): Promise<number[]> {
    const response = await this.openai.embeddings.create({
      model: this.config.model,
      input: text,
      encoding_format: "float",
    });

    return response.data[0].embedding;
  }

  async embedChunks(chunks: string[]): Promise<number[][]> {
    if (chunks.length === 0) return [];

    const response = await this.openai.embeddings.create({
      model: this.config.model,
      input: chunks,
      encoding_format: "float",
    });

    return response.data.map((i) => i.embedding);
  }
}

export default OpenAIEmbeddingProvider;

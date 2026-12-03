export interface IEmbeddingsProvider {
  embedChunk(text: string): Promise<number[]>;
  embedChunks(text: string[]): Promise<number[][]>;
}

export interface EmbeddingConfig {
  apiKey: string;
  model: string;
}

export interface IRecursiveCharacterChunker {
  textSplitter(content: string): Promise<string[]>;
}

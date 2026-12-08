import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import type { IRecursiveCharacterChunker } from "./types/chunker.interface";

export class RecursiveCharacterChunker implements IRecursiveCharacterChunker {
  constructor(chunkSize: number, chunkOverlap: number) {
    this.splitter = new RecursiveCharacterTextSplitter({
      chunkSize: chunkSize,
      chunkOverlap: chunkOverlap,
    });
  }

  private splitter;

  public async textSplitter(content: string) {
    return await this.splitter.splitText(content);
  }
}

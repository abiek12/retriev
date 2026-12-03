import type { IFileLoader } from "../types/loader.interface";

export class TextLoader implements IFileLoader {
  async load(source: string | Blob): Promise<string> {
    // Strings are source content; file contents can be supplied as a Blob.
    return typeof source === "string" ? source : source.text();
  }
}

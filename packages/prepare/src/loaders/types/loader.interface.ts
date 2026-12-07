import type { FileType } from "./file-type.enum";

export interface IFileLoader {
  load(source: string | Blob): Promise<string>;
}

export interface IFileLoaderFactory {
  createFileLoader(type: FileType): IFileLoader;
}

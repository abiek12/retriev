export interface IFileLoader {
  load(source: string | Blob): Promise<string>;
}

import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import type { IFileLoader } from "../types/loader.interface";

export class PdfLoader implements IFileLoader {
  async load(source: string | Blob): Promise<string> {
    const loader = new PDFLoader(source, { splitPages: false });
    const doc = await loader.load();

    return doc.map((page) => page.pageContent).join("\n\n");
  }
}

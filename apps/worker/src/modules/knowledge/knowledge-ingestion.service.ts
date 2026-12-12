import { KnowledgeIngestionJob } from "@repo/shared";
import { IKnowledgeIngestion } from "./types/knowledge-ingestion.interface";
import type { IApiKeyRepository, IKnowledgeRepository } from "@repo/database";
import { logger } from "../../common/utils/logger.util";
import {
  FileType,
  type IFileLoaderFactory,
  type IRecursiveCharacterChunker,
} from "@repo/prepare";
import { decrypt } from "@repo/security";
import type { Env } from "../../config/env";

class KnowledgeIngestionService implements IKnowledgeIngestion {
  constructor(
    private readonly repository: IKnowledgeRepository,
    private readonly contentLoader: IFileLoaderFactory,
    private readonly chunker: IRecursiveCharacterChunker,
    private readonly apiKeyRepository: IApiKeyRepository,
    private readonly env: Pick<Env, "encryptionKey">,
  ) {}

  async process(job: KnowledgeIngestionJob): Promise<void> {
    // 1. Fetch the knowledge base and its source using knowledgeBaseId + userId.
    const { knowledgeBaseId, userId } = job.data;
    const existingKnowledgeBase = await this.repository.findById(
      knowledgeBaseId,
      userId,
    );

    if (!existingKnowledgeBase) {
      logger.error(`Knowledge base (${knowledgeBaseId}) not found: Skipping!`);
      return;
    }

    // 2. Check whether this job needs processing.
    //    Skip deleted records and jobs that have already completed.
    if (existingKnowledgeBase.knowledge.status === "ready") {
      logger.error("Knowledge base is already ready: Skipping!");
      return;
    }

    // 3. Update status to "processing" and clear the previous error.
    await this.repository.updateStatus(knowledgeBaseId, userId, "processing");

    // 4. Select the loader based on the knowledge type.
    //    Text: use source.content. File: download and extract its text.
    // 5. Normalize the extracted text and reject empty content.
    let content: string;
    if (existingKnowledgeBase.type === "text") {
      const loader = this.contentLoader.createFileLoader(FileType.TEXT);
      content = await loader.load(existingKnowledgeBase.source.content);
    } else {
      // FileSource has storageUrl and mimeType, not content.
      if (existingKnowledgeBase.source.mimeType !== "application/pdf") {
        throw new Error(
          `Unsupported file type: ${existingKnowledgeBase.source.mimeType ?? "unknown"}`,
        );
      }

      const loader = this.contentLoader.createFileLoader(FileType.PDF);
      const response = await fetch(existingKnowledgeBase.source.storageUrl);
      if (!response.ok) {
        throw new Error(
          `Failed to download knowledge file: ${response.status} ${response.statusText}`,
        );
      }

      const blob = await response.blob();
      content = await loader.load(blob);
    }
    if (!content.trim()) {
      throw new Error("Extracted content is empty");
    }

    // 6. Split the text into chunks with overlap and attach metadata.
    const chunks = await this.chunker.textSplitter(content);
    if (chunks.length === 0) {
      throw new Error("Extracted content did not produce any chunks");
    }

    // 7. Generate embeddings in batches.
    //    - Fetch user's embedding config
    const embeddingConfig = await this.apiKeyRepository.findByType(
      userId,
      "embedding",
    );
    if (!embeddingConfig) {
      throw new Error("No embedding configuration found for this user");
    }
    //    - Decrypt the api key
    const decryptedApiKey = await decrypt(
      embeddingConfig.encryptedKey,
      this.env.encryptionKey,
    );
    if (!decryptedApiKey.trim()) {
      throw new Error("Decrypted embedding API key is empty");
    }

    //    - Batch generate embeddings

    // 8. Upsert vectors using deterministic IDs so retries do not duplicate them.
    //    Include userId, knowledgeBaseId, chunkIndex, and chunk text in metadata.

    // 9. Update status to "ready" only after all vectors are stored successfully.

    // 10. Invalidate cached knowledge detail and list responses.

    // On failure: record the error and rethrow retryable failures to the consumer.
    // Mark permanently failed jobs as "failed" when retries are exhausted.
    // The consumer acknowledges the message after process() succeeds.

    console.log(job);
    return Promise.resolve();
  }
}

export default KnowledgeIngestionService;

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
import { EmbeddingProvider, EmbeddingFactory } from "@repo/embeddings";
import type { IVectorStore } from "@repo/vector-store";
import type { ICacheProvider } from "../../infrastructure/cache";
import { createCacheKey } from "../../common/utils/cache-key.util";

class KnowledgeIngestionService implements IKnowledgeIngestion {
  constructor(
    private readonly repository: IKnowledgeRepository,
    private readonly contentLoader: IFileLoaderFactory,
    private readonly chunker: IRecursiveCharacterChunker,
    private readonly apiKeyRepository: IApiKeyRepository,
    private readonly env: Pick<Env, "encryptionKey">,
    private readonly vectorStore: IVectorStore,
    private readonly cacheProvider: ICacheProvider,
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
    const cachePattern = createCacheKey("knowledge", userId, "*");
    if (existingKnowledgeBase.knowledge.status === "ready") {
      await this.cacheProvider.deleteByPattern(cachePattern);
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
        logger.error(
          `Unsupported file type: ${existingKnowledgeBase.source.mimeType ?? "unknown"}`,
        );
        throw new Error(
          `Unsupported file type: ${existingKnowledgeBase.source.mimeType ?? "unknown"}`,
        );
      }

      const loader = this.contentLoader.createFileLoader(FileType.PDF);
      const response = await fetch(existingKnowledgeBase.source.storageUrl);
      if (!response.ok) {
        logger.error(
          `Failed to download knowledge file: ${response.status} ${response.statusText}`,
        );
        throw new Error(
          `Failed to download knowledge file: ${response.status} ${response.statusText}`,
        );
      }

      const blob = await response.blob();
      content = await loader.load(blob);
    }
    if (!content.trim()) {
      logger.error("Extracted content is empty");
      throw new Error("Extracted content is empty");
    }

    // 6. Split the text into chunks with overlap and attach metadata.
    const chunks = await this.chunker.textSplitter(content);
    if (chunks.length === 0) {
      logger.error("Extracted content did not produce any chunks");
      throw new Error("Extracted content did not produce any chunks");
    }

    // 7. Generate embeddings in batches.
    // - Fetch user's embedding config
    const embeddingConfig = await this.apiKeyRepository.findByType(
      userId,
      "embedding",
    );
    if (!embeddingConfig) {
      logger.error("No embedding configuration found for this user");
      throw new Error("No embedding configuration found for this user");
    }
    // - Decrypt the api key
    const decryptedApiKey = await decrypt(
      embeddingConfig.encryptedKey,
      this.env.encryptionKey,
    );
    if (!decryptedApiKey.trim()) {
      logger.error("Decrypted embedding API key is empty");
      throw new Error("Decrypted embedding API key is empty");
    }

    // - Embedding provider
    if (embeddingConfig.provider !== EmbeddingProvider.OPENAI) {
      logger.error("Only OpenAI embeddings are currently supported");
      throw new Error("Only OpenAI embeddings are currently supported");
    }

    const embeddingProvider = EmbeddingFactory.create(
      EmbeddingProvider.OPENAI,
      {
        apiKey: decryptedApiKey,
        model: embeddingConfig.model,
      },
    );

    // - Batch generate embeddings
    const batchSize = 100;
    let start = 0;
    while (start < chunks.length) {
      const end = Math.min(start + batchSize, chunks.length);
      const batch = chunks.slice(start, end);

      let vectors: number[][];
      try {
        vectors = await embeddingProvider.embedChunks(batch);
        if (vectors.length !== batch.length) {
          throw new Error("Embedding count does not match chunk count");
        }
      } catch (error) {
        logger.error(
          { err: error, jobId: job.jobId, knowledgeBaseId, start, end },
          "Failed to embed chunks",
        );
        throw error;
      }

      // 8. Upsert vectors using deterministic IDs so retries do not duplicate them.
      // -  Include userId, knowledgeBaseId, chunkIndex, and chunk text in metadata.
      try {
        const records = vectors.map((values, index) => ({
          id: `${knowledgeBaseId}:${start + index}`,
          values,
          metadata: {
            userId,
            knowledgeBaseId,
            chunkIndex: start + index,
            text: batch[index],
          },
        }));
        await this.vectorStore.upsert(records, userId);
      } catch (error) {
        logger.error(
          { err: error, jobId: job.jobId, knowledgeBaseId, start, end },
          "Failed to upsert vectors",
        );
        throw error;
      }

      start = end;
    }

    // 9. Update status to "ready" only after all vectors are stored successfully.
    await this.repository.updateStatus(knowledgeBaseId, userId, "ready");

    // 10. Invalidate cached knowledge detail and list responses.
    await this.cacheProvider.deleteByPattern(cachePattern);

    logger.info(
      { jobId: job.jobId, knowledgeBaseId, userId },
      "Knowledge ingestion completed successfully",
    );
  }

  async handleFailure(
    job: KnowledgeIngestionJob,
    error: unknown,
  ): Promise<void> {
    const { knowledgeBaseId, userId } = job.data;
    const existingKnowledgeBase = await this.repository.findById(
      knowledgeBaseId,
      userId,
    );

    if (!existingKnowledgeBase) return;

    if (existingKnowledgeBase.knowledge.status !== "ready") {
      await this.repository.updateStatus(
        knowledgeBaseId,
        userId,
        "failed",
        "Knowledge ingestion failed after all retry attempts.",
      );
      logger.error(
        { err: error, jobId: job.jobId, knowledgeBaseId, userId },
        "Knowledge ingestion retries exhausted",
      );
    }

    await this.cacheProvider.deleteByPattern(
      createCacheKey("knowledge", userId, "*"),
    );
  }
}

export default KnowledgeIngestionService;

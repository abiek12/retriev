import { knowledgeIngestionJobSchema } from "@repo/shared";
import { logger } from "../common/utils/logger.util";
import KnowledgeIngestionService from "../modules/knowledge/knowledge-ingestion.service";
import {
  ApiKeyRepository,
  KnowledgeRepository,
  type Database,
} from "@repo/database";
import {
  FilePrepareFactory,
  RecursiveCharacterChunker,
} from "@repo/prepare/node";
import type { Env } from "../config/env";
import { VectorStoreFactory, VectorStoreProvider } from "@repo/vector-store";
import { RedisCacheProvider } from "../infrastructure/cache";

// Keep aligned with max_retries in wrangler.jsonc.
const MAX_RETRIES = 3;

export async function consumeQueue(
  batch: MessageBatch,
  db: Database,
  env: Env,
) {
  const repository = new KnowledgeRepository(db);
  const apiKeyRepository = new ApiKeyRepository(db);
  const contentLoader = new FilePrepareFactory();

  const chunkSize = 1000;
  const chunkOverlap = 150;
  const chunker = new RecursiveCharacterChunker(chunkSize, chunkOverlap);
  const vectorStore = VectorStoreFactory.create(VectorStoreProvider.PINECONE, {
    apiKey: env.pineconeApiKey,
    indexName: env.pineconeIndex,
  });
  const cacheProvider = new RedisCacheProvider({
    url: env.upstashRedisRestUrl,
    token: env.upstashRedisRestToken,
  });

  const ingestionService = new KnowledgeIngestionService(
    repository,
    contentLoader,
    chunker,
    apiKeyRepository,
    env,
    vectorStore,
    cacheProvider,
  );

  logger.info(
    { queue: batch.queue, count: batch.messages.length },
    "Consuming queue batch",
  );

  for (const message of batch.messages) {
    const result = knowledgeIngestionJobSchema.safeParse(message.body);
    // Validate the messsage body
    if (!result.success) {
      logger.error(
        { messageId: message.id, issues: result.error.issues },
        "Invalid ingestion job",
      );

      message.retry();
      continue;
    }

    const job = result.data;
    logger.info(
      {
        jobId: job.jobId,
        knowledgeBaseId: job.data.knowledgeBaseId,
        userId: job.data.userId,
      },
      "Ingestion job",
    );

    // Ingest the knowledge base
    try {
      // 1. Process the knowledge ingestion job
      await ingestionService.process(job);

      // 2. Acknowledge the message
      message.ack();
    } catch (error) {
      logger.error(
        {
          err: error,
          jobId: job.jobId,
          knowledgeBaseId: job.data.knowledgeBaseId,
          userId: job.data.userId,
        },
        "Failed to ingest knowledge base",
      );

      if (message.attempts >= MAX_RETRIES + 1) {
        try {
          await ingestionService.handleFailure(job, error);
        } catch (failureError) {
          logger.error(
            {
              err: failureError,
              jobId: job.jobId,
              knowledgeBaseId: job.data.knowledgeBaseId,
              userId: job.data.userId,
            },
            "Failed to record ingestion failure",
          );
        }
      }

      message.retry({ delaySeconds: 60 });
    }
  }
}

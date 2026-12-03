import { knowledgeIngestionJobSchema } from "@repo/shared";
import { logger } from "../common/utils/logger.util";
import KnowledgeIngestionService from "../modules/knowledge/knowledge-ingestion.service";

export async function consumeQueue(batch: MessageBatch) {
  const ingestionService = new KnowledgeIngestionService();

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

      message.retry({ delaySeconds: 60 });
    }
  }
}

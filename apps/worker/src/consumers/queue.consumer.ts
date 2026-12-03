import { knowledgeIngestionJobSchema } from "@repo/shared";
import KnowledgeIngestionService from "../modules/knowledge/knowledge-ingestion.service";

export async function consumeQueue(batch: MessageBatch) {
  const ingestionService = new KnowledgeIngestionService();

  console.info("Consuming queue batch", {
    queue: batch.queue,
    count: batch.messages.length,
  });

  for (const message of batch.messages) {
    const result = knowledgeIngestionJobSchema.safeParse(message.body);
    // Validate the messsage body
    if (!result.success) {
      console.error("Invalid ingestion job", {
        messageId: message.id,
        issues: result.error.issues,
      });

      message.retry();
      continue;
    }

    const job = result.data;
    console.info("Ingestion job", {
      jobId: job.jobId,
      knowledgeBaseId: job.data.knowledgeBaseId,
      userId: job.data.userId,
    });

    // Ingest the knowledge base
    try {
      // 1. Process the knowledge ingestion job
      await ingestionService.process(job);

      // 2. Acknowledge the message
      message.ack();
    } catch (error) {
      console.error("Failed to ingest knowledge base", {
        jobId: job.jobId,
        knowledgeBaseId: job.data.knowledgeBaseId,
        userId: job.data.userId,
      });

      message.retry({ delaySeconds: 60 });
    }
  }
}

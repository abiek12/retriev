import { KnowledgeIngestionJob } from "@repo/shared";
import { IKnowledgeIngestion } from "./types/knowledge-ingestion.interface";
import { IKnowledgeRepository } from "@repo/database";
import { logger } from "../../common/utils/logger.util";

class KnowledgeIngestionService implements IKnowledgeIngestion {
  constructor(private readonly repository: IKnowledgeRepository) {}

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

    // 6. Split the text into chunks with overlap and attach metadata.

    // 7. Generate embeddings in batches.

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

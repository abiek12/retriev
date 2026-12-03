import { KnowledgeIngestionJob } from "@repo/shared";
import { IKnowledgeIngestion } from "./types/knowledge-ingestion.interface";
import { IKnowledgeRepository } from "@repo/database";
import { logger } from "../../common/utils/logger.util";

class KnowledgeIngestionService implements IKnowledgeIngestion {
  constructor(private readonly repository: IKnowledgeRepository) {}

  async process(job: KnowledgeIngestionJob): Promise<void> {
    // 1. Validate knowledge base
    const { knowledgeBaseId, userId } = job.data;
    const existingKnowledgeBase = await this.repository.findById(
      knowledgeBaseId,
      userId,
    );

    if (!existingKnowledgeBase) {
      logger.error(`Knowledge base not found: ${knowledgeBaseId}`);
      throw new Error("Knowledge base not found");
    }

    // 2. Switch to the appropriate knowledge ingestion strategy

    // 3. Split the knowledge ingestion job into smaller chunks

    // 4. Process each chunk

    // 5. Embed the processed chunks

    // 6. Store the embeddings in the vector store

    // 7. Update the knowledge base status

    // 8. Return the updated knowledge base status

    console.log(job);
    return Promise.resolve();
  }
}

export default KnowledgeIngestionService;

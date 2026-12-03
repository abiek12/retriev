import type { Database } from "@repo/database";
import { fileSource, knowledgeBase, textSource } from "@repo/database/schema";
import { and, eq } from "drizzle-orm";
import type { IKnowledgeRepository } from "./types/knowledge.repository.interface";
import type {
  Knowledge,
  KnowledgeBaseStatus,
  KnowledgeDetails,
} from "./types/knowledge.types";

class KnowledgeRepository implements IKnowledgeRepository {
  constructor(private readonly db: Database) {}

  async findById(id: string, userId: string): Promise<KnowledgeDetails | null> {
    const [knowledge] = await this.db
      .select()
      .from(knowledgeBase)
      .where(and(eq(knowledgeBase.id, id), eq(knowledgeBase.userId, userId)))
      .limit(1);

    // Verify ownership before reading source content.
    if (!knowledge) return null;

    switch (knowledge.type) {
      case "text": {
        const [source] = await this.db
          .select()
          .from(textSource)
          .where(eq(textSource.knowledgeBaseId, knowledge.id))
          .limit(1);
        if (!source) {
          throw new Error(`Text source is missing for knowledge base ${id}`);
        }
        return { type: "text", knowledge, source };
      }
      case "file": {
        const [source] = await this.db
          .select()
          .from(fileSource)
          .where(eq(fileSource.knowledgeBaseId, knowledge.id))
          .limit(1);
        if (!source) {
          throw new Error(`File source is missing for knowledge base ${id}`);
        }
        return { type: "file", knowledge, source };
      }
    }
  }

  async updateStatus(
    id: string,
    userId: string,
    status: KnowledgeBaseStatus,
    message?: string,
  ): Promise<Pick<Knowledge, "id"> | null> {
    const [record] = await this.db
      .update(knowledgeBase)
      .set({
        status,
        errorMessage: status === "failed" ? (message ?? null) : null,
        updatedAt: new Date(),
      })
      .where(and(eq(knowledgeBase.id, id), eq(knowledgeBase.userId, userId)))
      .returning({ id: knowledgeBase.id });
    return record ?? null;
  }
}

export default KnowledgeRepository;

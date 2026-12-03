import { fileSource, knowledgeBase, textSource } from "../../schema";
import { BaseRepository } from "../base";
import type {
  Knowledge,
  KnowledgeBaseStatus,
  KnowledgeDetails,
  KnowledgeListResult,
  KnowledgeListQuery,
  NewTextKnowledge,
  UpdateKnowledge,
} from "./types/knowledge.types";
import type { IKnowledgeRepository } from "./types/knowledge.repository.interface";
import { and, count, desc, eq, ilike } from "drizzle-orm";

export class KnowledgeRepository
  extends BaseRepository
  implements IKnowledgeRepository
{
  createText = async (payload: NewTextKnowledge): Promise<Knowledge> => {
    return this.db.transaction(async (tx) => {
      const [newKnowledgeBase] = await tx
        .insert(knowledgeBase)
        .values({
          userId: payload.userId,
          title: payload.title,
          description: payload.description,
          type: "text",
        })
        .returning();

      if (!newKnowledgeBase) {
        throw new Error("Failed to create text knowledge base");
      }

      await tx.insert(textSource).values({
        content: payload.content,
        knowledgeBaseId: newKnowledgeBase.id,
      });

      return newKnowledgeBase;
    });
  };

  findMany = async (
    userId: string,
    query: KnowledgeListQuery,
  ): Promise<KnowledgeListResult> => {
    const { page, limit, search, type, status } = query;
    const offset = (page - 1) * limit;
    const conditions = [eq(knowledgeBase.userId, userId)];

    if (search) {
      conditions.push(ilike(knowledgeBase.title, `%${search}%`));
    }
    if (type) {
      conditions.push(eq(knowledgeBase.type, type));
    }
    if (status) {
      conditions.push(eq(knowledgeBase.status, status));
    }

    const where = and(...conditions);

    const [recordCount, records] = await Promise.all([
      this.db.select({ total: count() }).from(knowledgeBase).where(where),
      this.db
        .select()
        .from(knowledgeBase)
        .where(where)
        .orderBy(desc(knowledgeBase.updatedAt))
        .limit(limit)
        .offset(offset),
    ]);

    return {
      records,
      total: recordCount[0]?.total ?? 0,
    };
  };

  findById = async (
    id: string,
    userId: string,
  ): Promise<KnowledgeDetails | null> => {
    const [knowledge] = await this.db
      .select()
      .from(knowledgeBase)
      .where(and(eq(knowledgeBase.id, id), eq(knowledgeBase.userId, userId)))
      .limit(1);

    if (!knowledge) {
      return null;
    }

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
  };

  updateById = async (
    id: string,
    userId: string,
    payload: UpdateKnowledge,
  ): Promise<Knowledge | null> => {
    const [record] = await this.db
      .update(knowledgeBase)
      .set({ ...payload, updatedAt: new Date() })
      .where(and(eq(knowledgeBase.id, id), eq(knowledgeBase.userId, userId)))
      .returning();

    return record ?? null;
  };

  deleteById = async (
    id: string,
    userId: string,
  ): Promise<Pick<Knowledge, "id"> | null> => {
    const [record] = await this.db
      .delete(knowledgeBase)
      .where(and(eq(knowledgeBase.id, id), eq(knowledgeBase.userId, userId)))
      .returning({ id: knowledgeBase.id });

    return record ?? null;
  };

  updateStatus = async (
    id: string,
    userId: string,
    status: KnowledgeBaseStatus,
    message?: string,
  ): Promise<Pick<Knowledge, "id"> | null> => {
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
  };
}

export default KnowledgeRepository;

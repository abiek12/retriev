import type { IBaseRepository } from "../../base";
import type {
  Knowledge,
  KnowledgeBaseStatus,
  KnowledgeDetails,
  KnowledgeListResult,
  KnowledgeListQuery,
  NewTextKnowledge,
  UpdateKnowledge,
} from "./knowledge.types";

export interface IKnowledgeRepository extends IBaseRepository {
  createText: (payload: NewTextKnowledge) => Promise<Knowledge>;

  findMany: (
    userId: string,
    query: KnowledgeListQuery,
  ) => Promise<KnowledgeListResult>;

  findById: (id: string, userId: string) => Promise<KnowledgeDetails | null>;

  updateById: (
    id: string,
    userId: string,
    payload: UpdateKnowledge,
  ) => Promise<Knowledge | null>;

  deleteById: (
    id: string,
    userId: string,
  ) => Promise<Pick<Knowledge, "id"> | null>;

  updateStatus: (
    id: string,
    userId: string,
    status: KnowledgeBaseStatus,
    message?: string,
  ) => Promise<Pick<Knowledge, "id"> | null>;
}

// The ingestion service needs only these operations, not the entire CRUD API.
export type IKnowledgeIngestionRepository = Pick<
  IKnowledgeRepository,
  "findById" | "updateStatus"
>;

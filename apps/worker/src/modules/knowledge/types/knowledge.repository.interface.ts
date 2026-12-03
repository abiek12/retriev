import {
  Knowledge,
  KnowledgeBaseStatus,
  KnowledgeDetails,
} from "./knowledge.types";

export interface IKnowledgeRepository {
  findById: (id: string, userId: string) => Promise<KnowledgeDetails | null>;

  updateStatus: (
    id: string,
    userId: string,
    status: KnowledgeBaseStatus,
    message?: string,
  ) => Promise<Pick<Knowledge, "id"> | null>;
}

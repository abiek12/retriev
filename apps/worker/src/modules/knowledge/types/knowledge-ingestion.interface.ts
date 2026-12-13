import { KnowledgeIngestionJob } from "@repo/shared";

export interface IKnowledgeIngestion {
  process(job: KnowledgeIngestionJob): Promise<void>;
  handleFailure(job: KnowledgeIngestionJob, error: unknown): Promise<void>;
}

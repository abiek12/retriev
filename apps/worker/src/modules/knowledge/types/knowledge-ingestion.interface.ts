import { KnowledgeIngestionJob } from "@repo/shared";

export interface IKnowledgeIngestion {
  process(job: KnowledgeIngestionJob): Promise<void>;
}

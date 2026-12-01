import z from "zod/v3";

export const knowledgeIngestionJobSchema = z.object({
  jobId: z.string().uuid(),
  version: z.literal(1),
  type: z.literal("knowledge.ingest"),
  knowledgeBaseId: z.string().uuid(),
  userId: z.string().uuid(),
  createdAt: z.string().datetime(),
});

export type KnowledgeIngestionJob = z.infer<typeof knowledgeIngestionJobSchema>;

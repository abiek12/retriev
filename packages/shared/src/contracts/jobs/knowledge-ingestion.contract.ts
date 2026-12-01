import z from "zod";
import { queueMessageSchema } from "./queue-message.contract";

export const knowledgeIngestionDataSchema = z.object({
  knowledgeBaseId: z.uuid(),
  userId: z.uuid(),
});

export const knowledgeIngestionJobSchema = queueMessageSchema.extend({
  type: z.literal("knowledge.ingest"),
  data: knowledgeIngestionDataSchema,
});

export type KnowledgeIngestionData = z.infer<
  typeof knowledgeIngestionDataSchema
>;

export type KnowledgeIngestionJob = z.infer<typeof knowledgeIngestionJobSchema>;

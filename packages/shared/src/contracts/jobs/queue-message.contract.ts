import z from "zod";

export const queueMessageSchema = z.object({
  jobId: z.uuid(),
  version: z.literal(1),
  type: z.literal("knowledge.ingest"),
  createdAt: z.date(),
  data: z.unknown(),
});

export type QueueMessage<TData = unknown> = Omit<
  z.infer<typeof queueMessageSchema>,
  "data"
> & {
  data: TData;
};

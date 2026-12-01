import z from "zod";

export const queueMessageSchema = z.object({
  jobId: z.uuid(),
  version: z.literal(1),
  type: z.string().min(1),
  createdAt: z.iso.datetime(),
  data: z.unknown(),
});

export type QueueMessage<TData = unknown> = Omit<
  z.infer<typeof queueMessageSchema>,
  "data"
> & {
  data: TData;
};

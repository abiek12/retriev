import { QueueMessage } from "@repo/shared";

export interface IQueueProvider<TData = unknown> {
  publish(message: QueueMessage<TData>): Promise<void>;
}

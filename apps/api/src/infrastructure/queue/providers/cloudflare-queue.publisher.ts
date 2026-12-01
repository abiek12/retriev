import { QueueMessage } from "@repo/shared";
import { IQueueProvider } from "../types/queue.interface";

class CloudflareQueueProvider implements IQueueProvider<unknown> {
  constructor() {}

  async publish(message: QueueMessage): Promise<void> {
    console.log(message);
    // Call cloudflare REST Apis
  }
}

export default CloudflareQueueProvider;

import { KnowledgeIngestionJob } from "@repo/shared";
import { IQueueProvider } from "../types/queue.interface";

class CloudflareQueueProvider implements IQueueProvider<KnowledgeIngestionJob> {
  constructor() {}

  async publish(message: KnowledgeIngestionJob): Promise<void> {
    console.log(message);
    // Call cloudflare REST Apis
  }
}

export default CloudflareQueueProvider;

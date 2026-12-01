import Cloudflare from "cloudflare";
import type { QueueMessage } from "@repo/shared";
import type { IQueueProvider } from "../types/queue.interface";
import { env } from "@/config/env";
import { logger } from "@/common/utils";

class CloudflareQueueProvider implements IQueueProvider<unknown> {
  constructor(
    private readonly client = new Cloudflare({
      apiToken: env.cloudflareQueueApiToken,
      timeout: 10_000,
      // A response can be lost after acceptance. Avoid automatic duplicate sends.
      maxRetries: 0,
    }),
  ) {}

  async publish(message: QueueMessage): Promise<void> {
    try {
      await this.client.queues.messages.push(env.cloudflareQueueId, {
        account_id: env.cloudflareAccountId,
        body: message,
        content_type: "json",
      });
      logger.info("Published message to Cloudflare Queue");
    } catch (error) {
      logger.error(
        error instanceof Cloudflare.APIError
          ? { status: error.status, name: error.name }
          : { name: "QueuePublishError" },
        "Failed to publish message to Cloudflare Queue",
      );
      throw new Error("Failed to publish message to Cloudflare Queue");
    }
  }
}

export default CloudflareQueueProvider;

import { QueueMessage } from "@repo/shared";
import { IQueueProvider } from "../types/queue.interface";
import { env } from "@/config/env";
import { Logger } from "pino";
import { logger } from "@/common/utils";

class CloudflareQueueProvider implements IQueueProvider<unknown> {
  private logger: Logger = logger;
  constructor() {}

  async publish(message: QueueMessage): Promise<void> {
    // Call cloudflare REST Apis

    try {
      const url = `https://api.cloudflare.com/client/v4/accounts/${env.cloudflareAccountId}/queues/${env.cloudflareQueueId}/messages`;
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${env.cloudflareQueueApiToken}`,
        },
        body: JSON.stringify(message),
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(errorText);
        throw new Error("Failed to publish message to Cloudflare Queue");
      }

      const data = await response.json();
      this.logger.info(data);
    } catch (error) {
      this.logger.error(error);
      throw new Error("Failed to publish message to Cloudflare Queue");
    }
  }
}

export default CloudflareQueueProvider;

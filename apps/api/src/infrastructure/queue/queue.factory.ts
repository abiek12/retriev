import CloudflareQueueProvider from "./providers/cloudflare-queue.publisher";
import { QueueProviders } from "./types/queue.enum";
import { IQueueProvider } from "./types/queue.interface";

export class QueueFactory {
  private static instance: IQueueProvider<unknown>;

  static getInstance(provider: QueueProviders) {
    if (this.instance) return this.instance;

    switch (provider) {
      case QueueProviders.CLOUDFLARE:
        this.instance = new CloudflareQueueProvider();
        break;

      default:
        throw new Error("Unsupported queue provider!");
    }

    return this.instance;
  }
}

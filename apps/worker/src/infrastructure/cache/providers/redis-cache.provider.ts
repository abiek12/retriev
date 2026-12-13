import { Redis } from "@upstash/redis/cloudflare";
import type { ICacheProvider } from "../types/cache.interface";

export class RedisCacheProvider implements ICacheProvider {
  private readonly client: Redis;

  constructor(config: { url: string; token: string }) {
    this.client = new Redis(config);
  }

  async deleteByPattern(pattern: string): Promise<void> {
    let cursor = "0";

    do {
      const [nextCursor, keys] = await this.client.scan(cursor, {
        match: pattern,
        count: 100,
      });
      cursor = nextCursor;

      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } while (cursor !== "0");
  }
}

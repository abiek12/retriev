import z from "zod";
import { logger } from "../common/utils/logger.util";

export const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  ENCRYPTION_KEY: z.string().min(1),
  CLOUDFLARE_QUEUE_ID: z.string().min(1),
  CLOUDFLARE_QUEUE_API_TOKEN: z.string().min(1),
  CLOUDFLARE_ACCOUNT_ID: z.string().min(1),
  PINECONE_API_KEY: z.string().min(1),
  PINECONE_INDEX: z.string().min(1),
  UPSTASH_REDIS_REST_URL: z.string().min(1),
  UPSTASH_REDIS_REST_TOKEN: z.string().min(1),
});

// Pass Cloudflare's bindings from the fetch or queue handler.
export const createEnv = (bindings: unknown) => {
  const parsedEnv = envSchema.safeParse(bindings);

  if (!parsedEnv.success) {
    logger.error(
      {
        issues: parsedEnv.error.issues.map((issue) => ({
          path: issue.path.join("."),
          message: issue.message,
          code: issue.code,
        })),
      },
      "Invalid environment variables",
    );

    throw new Error(
      "Worker configuration failed: invalid environment variables",
    );
  }

  return {
    databaseUrl: parsedEnv.data.DATABASE_URL,
    encryptionKey: parsedEnv.data.ENCRYPTION_KEY,
    cloudflareQueueId: parsedEnv.data.CLOUDFLARE_QUEUE_ID,
    cloudflareQueueApiToken: parsedEnv.data.CLOUDFLARE_QUEUE_API_TOKEN,
    cloudflareAccountId: parsedEnv.data.CLOUDFLARE_ACCOUNT_ID,
    pineconeApiKey: parsedEnv.data.PINECONE_API_KEY,
    pineconeIndex: parsedEnv.data.PINECONE_INDEX,
    upstashRedisRestUrl: parsedEnv.data.UPSTASH_REDIS_REST_URL,
    upstashRedisRestToken: parsedEnv.data.UPSTASH_REDIS_REST_TOKEN,
  };
};

export type Env = ReturnType<typeof createEnv>;

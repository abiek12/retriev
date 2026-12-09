import z from "zod";
import { logger } from "../common/utils/logger.util";

export const envSchema = z.object({
  DATABASE_URL: z.string().min(1),
  ENCRYPTION_KEY: z.string().min(1),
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
  };
};

export type Env = ReturnType<typeof createEnv>;

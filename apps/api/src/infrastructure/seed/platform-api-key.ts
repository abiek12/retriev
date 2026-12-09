import { logger } from "@/common/utils";
import { db } from "../database";
import { userApiKey } from "@repo/database";
import { encrypt } from "@repo/security";
import { env } from "@/config/env";
import { and, eq } from "drizzle-orm";

export const seedPlatformApiKeys = async (): Promise<void> => {
  try {
    const [existing] = await db
      .select({ id: userApiKey.id })
      .from(userApiKey)
      .where(
        and(
          eq(userApiKey.provider, "groq"),
          eq(userApiKey.type, "text"),
          eq(userApiKey.isPlatform, true),
        ),
      )
      .limit(1);

    if (existing) {
      logger.info("Platform API key already exists.");
      return;
    }

    await db.insert(userApiKey).values({
      title: "Retriev Platform Groq",
      userId: null,
      provider: "groq",
      encryptedKey: await encrypt(env.groqApiKey, env.encryptionKey),
      type: "text",
      model: "llama-3.1-8b-instant",
      isPlatform: true,
    });

    logger.info("Platform API key seeded successfully.");
  } catch (error) {
    logger.error("Error while seeding platform API keys!");
  }
};

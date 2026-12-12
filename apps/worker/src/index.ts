import { Hono } from "hono";
import { knowledgeIngestionJobSchema } from "@repo/shared";
import { consumeQueue } from "./consumers/queue.consumer";
import { createEnv } from "./config/env";
import { createWorkerDatabase } from "./infrastructure/database";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.get("/", (c) => {
  return c.text("consumer is running!");
});

// Only enabled by the local dev script; deployed workers return 404.
app.post("/test-queue", async (c) => {
  if (String(c.env.LOCAL_QUEUE_TESTING) !== "true") return c.notFound();

  const body: unknown = await c.req.json().catch(() => undefined);
  const parsed = knowledgeIngestionJobSchema.safeParse(body);
  if (!parsed.success) {
    return c.json(
      { error: "Invalid knowledge ingestion job", issues: parsed.error.issues },
      400,
    );
  }

  await c.env.TEST_QUEUE.send(parsed.data, { contentType: "json" });
  return c.json({ sent: true, jobId: parsed.data.jobId });
});

export default {
  fetch: app.fetch,

  async queue(batch: MessageBatch, bindings: CloudflareBindings) {
    const env = createEnv(bindings);
    const { db, client } = createWorkerDatabase(env);

    try {
      await consumeQueue(batch, db, env);
    } finally {
      await client.end();
    }
  },
};

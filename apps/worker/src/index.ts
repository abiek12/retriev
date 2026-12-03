import { Hono } from "hono";
import { consumeQueue } from "./consumers/queue.consumer";

const app = new Hono<{ Bindings: CloudflareBindings }>();

app.get("/", (c) => {
  return c.text("consumer is running!");
});

export default {
  fetch: app.fetch,

  async queue(
    batch: MessageBatch,
    env: CloudflareBindings,
    ctx: ExecutionContext,
  ) {
    await consumeQueue(batch, env, ctx);
  },
};

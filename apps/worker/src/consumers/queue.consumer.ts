export async function consumeQueue(
  batch: MessageBatch,
  env: CloudflareBindings,
  ctx: ExecutionContext,
) {
  console.info("Consuming queue batch", {
    queue: batch.queue,
    count: batch.messages.length,
  });

  console.log("Env:", env);
  console.log("Ctx:", ctx);

  for (const message of batch.messages) {
    console.info(message.body);
  }
}

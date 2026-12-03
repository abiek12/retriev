export async function consumeQueue(batch: MessageBatch) {
  console.info("Consuming queue batch", {
    queue: batch.queue,
    count: batch.messages.length,
  });

  for (const message of batch.messages) {
    console.info(message.body);
  }
}

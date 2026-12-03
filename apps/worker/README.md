```txt
npm install
npm run dev
```

```txt
npm run deploy
```

[For generating/synchronizing types based on your Worker configuration run](https://developers.cloudflare.com/workers/wrangler/commands/#types):

```txt
npm run cf-typegen
```

Pass the `CloudflareBindings` as generics when instantiating `Hono`:

```ts
// src/index.ts
const app = new Hono<{ Bindings: CloudflareBindings }>();
```

## Test the local queue

From `apps/worker`, run `bun run dev`. The dev script enables the local test
endpoint; normal deployments leave it disabled and return 404.

In another terminal, from `apps/worker`:

```sh
curl -X POST http://localhost:8787/test-queue \
  -H 'Content-Type: application/json' \
  --data-binary @examples/knowledge-job.json
```

Use the port printed by Wrangler if it differs. The response includes `sent: true`
and the job ID. After the batch wait (up to five seconds), the Wrangler terminal
prints the queue name, message count, and job body. Invalid JSON or invalid job
payloads return 400 without enqueueing a message.

Wrangler simulates this queue locally. The API publisher sends to Cloudflare's
remote queue and will not trigger this local consumer. These IDs are test values,
not actual database records.

The current consumer logs messages only. Returning successfully acknowledges them;
it does not ingest content or update knowledge status. Keep this consumer local
until real processing is implemented. The handler does not log environment bindings
or execution context, which may contain sensitive configuration.

# @repo/vector-store

Shared vector-store adapters for the API and Worker. Apps supply credentials;
the package does not read environment variables.

```ts
import { VectorStoreFactory, VectorStoreProvider } from "@repo/vector-store";

const store = VectorStoreFactory.create(VectorStoreProvider.PINECONE, {
  apiKey: env.pineconeApiKey,
  indexName: env.pineconeIndex,
});

await store.upsert(records, userId);
const matches = await store.similaritySearch(queryVector, 5, userId);
```

Both operations require an explicit namespace. Use the same namespace for
indexing and retrieval; an empty string selects the default namespace.

Records contain `id`, `values`, and optional metadata. Search returns an array
of matches containing `id`, optional `score`, and optional metadata.

The caller owns batching. Each non-empty upsert makes one request and accepts
at most 1,000 records and 2,000,000 bytes of JSON, including metadata and the
namespace. Requests exceeding either limit throw before uploading; reduce the
caller's batch size when this happens. Upsert and search failures propagate
to the caller.

Pinecone is implemented. MongoDB remains a placeholder that throws on use;
PGVector is not implemented.

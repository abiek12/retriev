export type VectorMetadata = Record<
  string,
  string | number | boolean | string[]
>;

export type VectorRecord = {
  id: string;
  values: number[];
  metadata?: VectorMetadata;
};

export type VectorMatch = {
  id: string;
  score?: number;
  metadata?: VectorMetadata;
};

export type VectorStoreConfig = {
  apiKey: string;
  indexName: string;
};

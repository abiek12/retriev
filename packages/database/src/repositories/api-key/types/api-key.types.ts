import type { userApiKey } from "../../../schema";
import type { InferInsertModel, InferSelectModel } from "drizzle-orm";

export type ApiKey = InferSelectModel<typeof userApiKey>;
export type NewApiKey = InferInsertModel<typeof userApiKey>;

export type ApiKeyListQuery = {
  page: number;
  limit: number;
  search?: string;
  provider?: ApiKey["provider"];
  type?: ApiKey["type"];
};

export type ApiKeyListResult = {
  records: ApiKey[];
  total: number;
};

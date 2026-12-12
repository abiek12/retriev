import type { IBaseRepository } from "../../base";
import type {
  NewApiKey,
  ApiKey,
  ApiKeyListQuery,
  ApiKeyListResult,
} from "./api-key.types";

export interface IApiKeyRepository extends IBaseRepository {
  create: (data: NewApiKey) => Promise<Pick<ApiKey, "id">>;

  findMany: (
    userId: string,
    queries: ApiKeyListQuery,
  ) => Promise<ApiKeyListResult>;

  findById: (id: string, userId: string) => Promise<ApiKey | null>;

  update: (
    id: string,
    userId: string,
    data: Partial<NewApiKey>,
  ) => Promise<ApiKey | null>;

  delete: (id: string, userId: string) => Promise<boolean>;

  findTypeConflict: (
    userId: string,
    type: ApiKey["type"],
  ) => Promise<ApiKey | null>;
}

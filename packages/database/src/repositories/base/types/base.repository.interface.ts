import type { Database } from "../../../client";

export interface IBaseRepository {
  readonly database: Database;
}

import type { Database } from "../../client";
import type { IBaseRepository } from "./types";

export abstract class BaseRepository implements IBaseRepository {
  constructor(protected readonly db: Database) {}

  get database(): Database {
    return this.db;
  }
}

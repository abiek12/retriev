import { createDatabase } from "@repo/database";
import type { Env } from "../../config/env";

export const createWorkerDatabase = (env: Env) => {
  return createDatabase(env.databaseUrl);
};

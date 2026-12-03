import {
  textSource,
  fileSource,
  knowledgeBase,
  knowledgeBaseStatusEnum,
} from "@repo/database";
import { InferEnum, InferSelectModel } from "drizzle-orm";

type TextSource = InferSelectModel<typeof textSource>;
type FileSource = InferSelectModel<typeof fileSource>;
export type Knowledge = InferSelectModel<typeof knowledgeBase>;
export type KnowledgeBaseStatus = InferEnum<typeof knowledgeBaseStatusEnum>;

export type KnowledgeDetails =
  | {
      type: "text";
      knowledge: Knowledge;
      source: TextSource;
    }
  | {
      type: "file";
      knowledge: Knowledge;
      source: FileSource;
    };

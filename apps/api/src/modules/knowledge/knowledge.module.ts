import { createInfrastructure } from "@/config/infrastructure";
import { db } from "../../infrastructure/database";
import KnowledgeController from "./knowledge.controller";
import {
  ApiKeyRepository,
  KnowledgeRepository,
} from "@repo/database/repositories";
import KnowledgeService from "./knowledge.service";

// Infra
const { cacheProvider, queueProvider } = createInfrastructure();

const knowledgeRepository = new KnowledgeRepository(db);
const apiKeyRepository = new ApiKeyRepository(db);

const knowledgeService = new KnowledgeService(
  knowledgeRepository,
  cacheProvider,
  queueProvider,
  apiKeyRepository,
);

export const knowledgeController = new KnowledgeController(knowledgeService);

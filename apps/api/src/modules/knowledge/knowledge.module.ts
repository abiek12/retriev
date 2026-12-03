import { createInfrastructure } from "@/config/infrastructure";
import { db } from "../../infrastructure/database";
import KnowledgeController from "./knowledge.controller";
import { KnowledgeRepository } from "@repo/database/repositories";
import KnowledgeService from "./knowledge.service";

// Infra
const { cacheProvider, queueProvider } = createInfrastructure();

const knowledgeRepository = new KnowledgeRepository(db);

const knowledgeService = new KnowledgeService(
  knowledgeRepository,
  cacheProvider,
  queueProvider,
);

export const knowledgeController = new KnowledgeController(knowledgeService);

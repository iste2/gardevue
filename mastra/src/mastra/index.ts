import { Mastra } from "@mastra/core/mastra"
import { PinoLogger } from "@mastra/loggers"
import { LibSQLStore } from "@mastra/libsql"
import { DuckDBStore } from "@mastra/duckdb"
import { MastraCompositeStore } from "@mastra/core/storage"
import {
  Observability,
  DefaultExporter,
  CloudExporter,
  SensitiveDataFilter,
} from "@mastra/observability"
import { weatherWorkflow } from "./workflows/weather-workflow"
import { enhanceItemWorkflow } from "./workflows/enhance-item-workflow"
import { generateModelWorkflow } from "./workflows/generate-model-workflow"
import { generateOutfitWorkflow } from "./workflows/generate-outfit-workflow"
import { weatherAgent } from "./agents/weather-agent"
import { clothingAgent } from "./agents/clothing-agent"
import { modelAgent } from "./agents/model-agent"
import { stilberaterAgent } from "./agents/stilberater-agent"
import { dressingPlannerAgent } from "./agents/dressing-planner-agent"
import { outfitQaAgent } from "./agents/outfit-qa-agent"
import {
  toolCallAppropriatenessScorer,
  completenessScorer,
  translationScorer,
} from "./scorers/weather-scorer"

export const mastra = new Mastra({
  server: {
    host: "0.0.0.0",
    port: Number(process.env.PORT) || 4111,
  },
  workflows: { weatherWorkflow, enhanceItemWorkflow, generateModelWorkflow, generateOutfitWorkflow },
  agents: { weatherAgent, clothingAgent, modelAgent, stilberaterAgent, dressingPlannerAgent, outfitQaAgent },
  scorers: {
    toolCallAppropriatenessScorer,
    completenessScorer,
    translationScorer,
  },
  storage: new MastraCompositeStore({
    id: "composite-storage",
    default: new LibSQLStore({
      id: "mastra-storage",
      url: "file:./mastra.db",
    }),
    domains: {
      observability: await new DuckDBStore().getStore("observability"),
    },
  }),
  logger: new PinoLogger({
    name: "Mastra",
    level: "info",
  }),
  observability: new Observability({
    configs: {
      default: {
        serviceName: "mastra",
        exporters: [
          new DefaultExporter(), // Persists traces to storage for Mastra Studio
          new CloudExporter(), // Sends traces to Mastra Cloud (if MASTRA_CLOUD_ACCESS_TOKEN is set)
        ],
        spanOutputProcessors: [
          new SensitiveDataFilter(), // Redacts sensitive data like passwords, tokens, keys
        ],
      },
    },
  }),
})

import { createTool } from "@mastra/core/tools"
import { z } from "zod"
import { POSE_PRESETS } from "../workflows/generate-outfit-workflow"

const poseKeys = Object.keys(POSE_PRESETS) as [string, ...string[]]

export { POSE_PRESETS }

export const generateOutfitTool = createTool({
  id: "generate-outfit",
  description:
    "Generiert ein fotorealistisches Bild eines Outfits: ein Model trägt die angegebenen Kleidungsstücke in einer bestimmten Pose. Akzeptiert Item-IDs und Model-ID, löst die Bilder automatisch auf.",
  inputSchema: z.object({
    itemIds: z
      .array(z.string())
      .describe("PocketBase-IDs der Kleidungsstücke"),
    itemDescriptions: z
      .array(z.string())
      .describe("Beschreibungen der Kleidungsstücke"),
    modelId: z
      .string()
      .describe("PocketBase-ID des Models"),
    modelDescription: z
      .string()
      .describe("Beschreibung des Models (z.B. 'Max, männlich, athletisch, 180cm')"),
    dressingInstruction: z
      .string()
      .describe(
        "Ankleideanweisung (z.B. 'zuerst die Hose, dann das Hemd untucked, darüber den Pullover')"
      ),
    pose: z
      .enum(poseKeys)
      .describe("Pose-Preset für das Model"),
  }),
  outputSchema: z.object({
    imageBase64: z.string(),
    imageMimeType: z.string(),
    itemIds: z.array(z.string()),
    modelId: z.string(),
    dressingInstruction: z.string(),
    pose: z.string(),
    qualityScore: z.number().optional(),
    qualityWarnings: z.array(z.string()).optional(),
  }),
  execute: async (inputData, context) => {
    const pbToken = context?.requestContext?.get("pb-token") as string
    if (!pbToken) throw new Error("PocketBase auth token missing from request context")

    const mastra = context?.mastra
    if (!mastra) throw new Error("Mastra instance not available in tool context")

    const workflow = mastra.getWorkflow("generateOutfitWorkflow")
    const run = await workflow.createRun()
    const result = await run.start({
      inputData: { ...inputData, pbToken },
    })

    if (result.status !== "success") {
      const errorMsg = result.status === "failed" ? (result as any).error?.message : result.status
      throw new Error(`Workflow fehlgeschlagen: ${errorMsg}`)
    }

    return result.result
  },
  toModelOutput: (output) => {
    // Only return text to the agent — NOT the image.
    // The base64 image is large and would overflow the agent's context.
    // The frontend receives the full tool output (including imageBase64) via streaming.
    return {
      type: "content",
      value: [
        {
          type: "text",
          text: `Outfit-Bild wurde erfolgreich generiert. Items: ${output.itemIds.join(", ")}. Pose: ${output.pose}. Qualität: ${output.qualityScore ?? "?"}/10.${output.qualityWarnings?.length ? ` Warnungen: ${output.qualityWarnings.join("; ")}` : ""}`,
        },
      ],
    }
  },
})

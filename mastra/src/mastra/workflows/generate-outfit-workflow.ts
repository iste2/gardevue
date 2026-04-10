import { createWorkflow, createStep } from "@mastra/core/workflows"
import { Agent } from "@mastra/core/agent"
import { z } from "zod"

export const POSE_PRESETS: Record<string, string> = {
  "standing-side": "Stehend, seitlich gedreht",
  "walking": "Gehend, natürliche Armbewegung",
  "sitting": "Sitzend auf Hocker, aufrecht",
  "leaning": "Lässig an Wand gelehnt",
  "hands-in-pockets": "Stehend, Hände in den Taschen",
  "casual-stance": "Lässig, Gewicht auf einem Bein",
}

const poseKeys = Object.keys(POSE_PRESETS) as [string, ...string[]]

const PB_URL = process.env.POCKETBASE_URL || "http://localhost:8090"

// ── Schemas ──────────────────────────────────────────────────────────

const dressingStepSchema = z.object({
  instruction: z.string(),
  itemIndices: z.array(z.number()),
})

type ImageData = { base64: string; mimeType: string }

const workflowInputSchema = z.object({
  itemIds: z.array(z.string()),
  itemDescriptions: z.array(z.string()),
  modelId: z.string(),
  modelDescription: z.string(),
  dressingInstruction: z.string(),
  pose: z.enum(poseKeys),
  pbToken: z.string(),
})

const workflowOutputSchema = z.object({
  imageBase64: z.string(),
  imageMimeType: z.string(),
  itemIds: z.array(z.string()),
  modelId: z.string(),
  dressingInstruction: z.string(),
  pose: z.string(),
})

// ── Helpers ──────────────────────────────────────────────────────────

function cleanId(id: string): string {
  return id.replace(/^\[|\]$/g, "")
}

async function fetchImageAsBase64(url: string): Promise<ImageData> {
  const response = await fetch(url)
  if (!response.ok) throw new Error(`Failed to fetch image from ${url}: ${response.status}`)
  const buffer = await response.arrayBuffer()
  return {
    base64: Buffer.from(buffer).toString("base64"),
    mimeType: response.headers.get("content-type") || "image/jpeg",
  }
}

async function resolveItemImageUrl(itemId: string, token: string): Promise<string> {
  const id = cleanId(itemId)
  const resp = await fetch(`${PB_URL}/api/collections/items/records/${id}`, {
    headers: { Authorization: token },
  })
  if (!resp.ok) throw new Error(`Item ${id} not found`)
  const record = await resp.json()
  return `${PB_URL}/api/files/${record.collectionId}/${record.id}/${record.image}`
}

async function resolveModelImageUrl(modelId: string, token: string): Promise<string> {
  const id = cleanId(modelId)
  const resp = await fetch(`${PB_URL}/api/collections/models/records/${id}`, {
    headers: { Authorization: token },
  })
  if (!resp.ok) throw new Error(`Model ${id} not found`)
  const record = await resp.json()
  const imageFile = record.generated_image || record.face_image
  return `${PB_URL}/api/files/${record.collectionId}/${record.id}/${imageFile}`
}

function extractBase64(file: { payload: { base64?: string; data?: string | Uint8Array; mimeType: string } }): string {
  return (
    file.payload.base64 ??
    (typeof file.payload.data === "string"
      ? file.payload.data
      : Buffer.from(file.payload.data!).toString("base64"))
  )
}

type ContentPart =
  | { type: "image"; image: string; mimeType: string }
  | { type: "text"; text: string }

// ── Outfit Image Agent ───────────────────────────────────────────────

const outfitImageAgent = new Agent({
  id: "outfit-image-agent",
  name: "Outfit Image Agent",
  instructions: [
    {
      role: "system",
      content: `Du bist ein Experte für Modefotografie und virtuelles Styling.

Du erhältst:
1. Ein REFERENZ-Foto des Models (Gesicht und Körperbau)
2. Optional ein Basisbild mit bereits angezogenen Kleidungsstücken
3. Fotos von 1-2 neuen Kleidungsstücken

Deine Aufgabe: Generiere ein fotorealistisches Ganzkörperfoto, auf dem das Model die Kleidungsstücke trägt.

QUALITÄTSANFORDERUNGEN (ALLE müssen erfüllt sein):

■ GESICHTSTREUE (höchste Priorität)
Das Gesicht MUSS dem Referenzfoto EXAKT entsprechen.
Keine Verzerrungen, keine veränderten Proportionen.
Gesichtszüge, Hautton, Haarfarbe und Frisur identisch zum Original.

■ KLEIDUNGSSTÜCKE — VOLLSTÄNDIGKEIT
ALLE angegebenen Kleidungsstücke MÜSSEN sichtbar im Bild sein.
KEINE zusätzlichen Kleidungsstücke erfinden oder hinzufügen.
Bereits getragene Kleidungsstücke NICHT verändern oder entfernen.

■ FARBE & TEXTUR — EXAKTE WIEDERGABE
Farben MÜSSEN exakt den Originalfotos der Kleidungsstücke entsprechen.
Material und Textur originalgetreu wiedergeben (Denim, Wolle, Seide etc.).
Muster korrekt übernehmen (Streifen, Karos, Prints, Strickmuster).

■ NATÜRLICHER SITZ
Kleidung muss realistisch am Körper sitzen.
Natürlicher Faltenwurf, keine schwebenden Stoffteile.
Proportionen passend zum Körperbau des Models.

■ KORREKTE PLATZIERUNG
Jedes Kleidungsstück an der richtigen Körperstelle.
Schichtung beachten (z.B. Hemd unter Jacke, Gürtel in Schlaufen).
Kragen, Manschetten und Accessoires korrekt platziert.

■ POSE & HINTERGRUND
Die Pose MUSS der Anweisung entsprechen und konsistent bleiben.
Neutraler Studio-Hintergrund (weiß oder hellgrau).
Professionelle Studiobeleuchtung.`,
    },
  ],
  model: "google/gemini-3.1-flash-image-preview",
})

// ── Step 1: Plan dressing steps ──────────────────────────────────────

const planDressingStepsStep = createStep({
  id: "plan-dressing-steps",
  description: "Splits a free-text dressing instruction into ordered steps with max 2 items each",
  inputSchema: workflowInputSchema,
  outputSchema: workflowInputSchema.extend({
    dressingSteps: z.array(dressingStepSchema),
  }),
  execute: async ({ inputData, mastra }) => {
    const agent = mastra.getAgent("dressingPlannerAgent")

    const itemList = inputData.itemDescriptions
      .map((desc, i) => `[${i}] ${desc}`)
      .join("\n")

    const response = await agent.generate(
      `Ankleideanweisung: ${inputData.dressingInstruction}\n\nVerfügbare Kleidungsstücke:\n${itemList}`,
      {
        structuredOutput: {
          schema: z.object({
            steps: z.array(dressingStepSchema),
          }),
        },
      }
    )

    const steps = response.object?.steps
    if (!steps || steps.length === 0) {
      return {
        ...inputData,
        dressingSteps: buildSequentialFallback(inputData.itemDescriptions),
      }
    }

    // Validate: all items must appear exactly once across all steps
    const allIndices = steps.flatMap((s) => s.itemIndices)
    const uniqueIndices = new Set(allIndices)

    const valid =
      uniqueIndices.size === inputData.itemIds.length &&
      allIndices.length === inputData.itemIds.length &&
      allIndices.every((idx) => idx >= 0 && idx < inputData.itemIds.length)

    if (!valid) {
      console.warn(
        `[generate-outfit] Planner returned invalid indices: ${JSON.stringify(allIndices)} for ${inputData.itemIds.length} items. Using sequential fallback.`
      )
      return {
        ...inputData,
        dressingSteps: buildSequentialFallback(inputData.itemDescriptions),
      }
    }

    return { ...inputData, dressingSteps: steps }
  },
})

function buildSequentialFallback(descriptions: string[]) {
  const steps: { instruction: string; itemIndices: number[] }[] = []
  for (let i = 0; i < descriptions.length; i += 2) {
    const indices = [i]
    if (i + 1 < descriptions.length) indices.push(i + 1)
    const descs = indices.map((idx) => descriptions[idx]).join(" und ")
    steps.push({ instruction: `Ziehe ${descs} an.`, itemIndices: indices })
  }
  return steps
}

// ── Step 2: Generate outfit iteratively ─────────────────────────────

const planOutputSchema = workflowInputSchema.extend({
  dressingSteps: z.array(dressingStepSchema),
})

const generateIterativelyStep = createStep({
  id: "generate-iteratively",
  description: "Generates the outfit image step by step without QA loops",
  inputSchema: planOutputSchema,
  outputSchema: workflowOutputSchema,
  execute: async ({ inputData }) => {
    const pbToken = inputData.pbToken

    // Resolve and fetch all images upfront
    const modelImageUrl = await resolveModelImageUrl(inputData.modelId, pbToken)
    const itemImageUrls = await Promise.all(
      inputData.itemIds.map((id) => resolveItemImageUrl(id, pbToken))
    )

    const modelImage = await fetchImageAsBase64(modelImageUrl)
    const itemImages = await Promise.all(
      itemImageUrls.map((url) => fetchImageAsBase64(url))
    )

    const poseDescription = POSE_PRESETS[inputData.pose] || inputData.pose
    let currentImage = modelImage

    for (let stepIdx = 0; stepIdx < inputData.dressingSteps.length; stepIdx++) {
      const step = inputData.dressingSteps[stepIdx]
      const stepItemImages = step.itemIndices.map((i) => ({
        image: itemImages[i],
        description: inputData.itemDescriptions[i],
      }))

      const content = buildGenerationContent({
        modelImage,
        currentImage,
        stepItemImages,
        step,
        stepIdx,
        poseDescription,
        modelDescription: inputData.modelDescription,
      })

      // Generate with one retry on empty response
      let generatedFile = null
      for (let attempt = 0; attempt < 2; attempt++) {
        const response = await outfitImageAgent.generate([{ role: "user", content }])
        generatedFile = response.files?.[0]

        if (generatedFile) break

        console.warn(
          `[generate-outfit] Schritt ${stepIdx + 1}, Versuch ${attempt + 1}: Kein Bild generiert. Antwort: ${response.text?.slice(0, 200)}`
        )
      }

      if (!generatedFile) {
        throw new Error(`Kein Bild in Schritt ${stepIdx + 1} generiert nach 2 Versuchen`)
      }

      currentImage = {
        base64: extractBase64(generatedFile),
        mimeType: generatedFile.payload.mimeType,
      }

      console.log(`[generate-outfit] Schritt ${stepIdx + 1}/${inputData.dressingSteps.length} abgeschlossen`)
    }

    return {
      imageBase64: currentImage.base64,
      imageMimeType: currentImage.mimeType,
      itemIds: inputData.itemIds.map(cleanId),
      modelId: cleanId(inputData.modelId),
      dressingInstruction: inputData.dressingInstruction,
      pose: inputData.pose,
    }
  },
})

// ── Generation Content Builder ───────────────────────────────────────

function buildGenerationContent(params: {
  modelImage: ImageData
  currentImage: ImageData
  stepItemImages: Array<{ image: ImageData; description: string }>
  step: { instruction: string; itemIndices: number[] }
  stepIdx: number
  poseDescription: string
  modelDescription: string
}): ContentPart[] {
  const { modelImage, currentImage, stepItemImages, step, stepIdx, poseDescription, modelDescription } = params
  const content: ContentPart[] = []

  // Always send original model photo as face reference
  content.push({ type: "image", image: modelImage.base64, mimeType: modelImage.mimeType })
  content.push({
    type: "text",
    text: `REFERENZ-Foto des Models: ${modelDescription}. Gesicht und Körperbau MÜSSEN exakt so aussehen.`,
  })

  // Base image (model on first step, intermediate result on later steps)
  if (stepIdx > 0) {
    content.push({ type: "image", image: currentImage.base64, mimeType: currentImage.mimeType })
    content.push({
      type: "text",
      text: "Aktueller Stand: Das Model trägt bereits Kleidungsstücke. Behalte ALLES exakt bei und füge NUR die neuen Kleidungsstücke hinzu.",
    })
  }

  // Item images for this step
  for (const item of stepItemImages) {
    content.push({ type: "image", image: item.image.base64, mimeType: item.image.mimeType })
    content.push({ type: "text", text: `Neues Kleidungsstück: ${item.description}` })
  }

  // Instructions
  const poseText =
    stepIdx === 0
      ? `Pose: ${poseDescription}`
      : `Behalte die Pose bei: ${poseDescription}`

  content.push({
    type: "text",
    text: `${step.instruction}\n\n${poseText}\n\nHintergrund: Neutraler Studio-Hintergrund (weiß oder hellgrau), professionelle Beleuchtung.\n\nGeneriere ein fotorealistisches Ganzkörperfoto.`,
  })

  return content
}

// ── Workflow ─────────────────────────────────────────────────────────

export const generateOutfitWorkflow = createWorkflow({
  id: "generate-outfit",
  inputSchema: workflowInputSchema,
  outputSchema: workflowOutputSchema,
})
  .then(planDressingStepsStep)
  .then(generateIterativelyStep)
  .commit()

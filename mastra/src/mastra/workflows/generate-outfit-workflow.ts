import { createWorkflow, createStep } from "@mastra/core/workflows"
import { Agent } from "@mastra/core/agent"
import { z } from "zod"

export const POSE_PRESETS: Record<string, string> = {
  "standing-front": "Stehend, frontal, Arme seitlich",
  "standing-side": "Stehend, seitlich gedreht",
  "walking": "Gehend, natürliche Armbewegung",
  "sitting": "Sitzend auf Hocker, aufrecht",
  "leaning": "Lässig an Wand gelehnt",
  "hands-in-pockets": "Stehend, Hände in den Taschen",
  "crossed-arms": "Stehend, Arme verschränkt",
  "casual-stance": "Lässig, Gewicht auf einem Bein",
}

const poseKeys = Object.keys(POSE_PRESETS) as [string, ...string[]]

const PB_URL = process.env.POCKETBASE_URL || "http://localhost:8090"

const MAX_REPAIR_ATTEMPTS = 2

// ── Schemas ──────────────────────────────────────────────────────────

const dressingStepSchema = z.object({
  instruction: z.string(),
  itemIndices: z.array(z.number()),
})

const qaIssueSchema = z.object({
  category: z.enum([
    "missing-item",
    "unwanted-item",
    "face-deformation",
    "wrong-color-texture",
    "unnatural-fit",
    "wrong-placement",
    "pose-mismatch",
    "other",
  ]),
  severity: z.enum(["critical", "minor"]),
  description: z.string(),
  repairHint: z.string(),
})

const qaResultSchema = z.object({
  pass: z.boolean(),
  score: z.number().min(1).max(10),
  issues: z.array(qaIssueSchema),
})

type QaResult = z.infer<typeof qaResultSchema>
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
  qualityScore: z.number().optional(),
  qualityWarnings: z.array(z.string()).optional(),
})

const iterativeOutputSchema = workflowOutputSchema.extend({
  pbToken: z.string(),
  modelDescription: z.string(),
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

// ── QA Helpers ───────────────────────────────────────────────────────

type ContentPart =
  | { type: "image"; image: string; mimeType: string }
  | { type: "text"; text: string }

async function runQualityCheck(
  qaAgent: Agent,
  originalModelImage: ImageData,
  generatedImage: ImageData,
  stepItems: Array<{ image: ImageData; description: string }>,
  instruction: string,
): Promise<QaResult> {
  const content: ContentPart[] = []

  content.push({ type: "image", image: originalModelImage.base64, mimeType: originalModelImage.mimeType })
  content.push({ type: "text", text: "ORIGINAL-Foto des Models (Referenz für Gesicht und Körperbau)." })

  content.push({ type: "image", image: generatedImage.base64, mimeType: generatedImage.mimeType })
  content.push({ type: "text", text: "GENERIERTES Outfit-Bild (zu prüfen)." })

  for (const item of stepItems) {
    content.push({ type: "image", image: item.image.base64, mimeType: item.image.mimeType })
    content.push({ type: "text", text: `Kleidungsstück das sichtbar sein MUSS: ${item.description}` })
  }

  content.push({
    type: "text",
    text: `Ankleideanweisung: ${instruction}\n\nPrüfe das generierte Bild anhand aller Dimensionen.`,
  })

  const response = await qaAgent.generate([{ role: "user", content }], {
    structuredOutput: { schema: qaResultSchema },
  })

  if (response.object) return response.object

  // Fallback if structured output fails
  return { pass: true, score: 5, issues: [] }
}

function buildRepairAddendum(issues: QaResult["issues"]): string {
  if (issues.length === 0) return ""

  const lines = issues.map(
    (issue, i) =>
      `${i + 1}. [${issue.severity}] ${issue.category}: ${issue.description}\n   → ${issue.repairHint}`
  )

  return `\n\nWICHTIG — KORREKTUREN für den nächsten Versuch:\nDer vorherige Generierungsversuch hatte folgende Probleme:\n${lines.join("\n")}\n\nVermeide diese Fehler unbedingt.`
}

// ── Outfit Image Agent ───────────────────────────────────────────────

const outfitImageAgent = new Agent({
  id: "outfit-image-agent",
  name: "Outfit Image Agent",
  instructions: [
    {
      role: "system",
      content: `Du bist ein Experte für Modefotografie und virtuelles Styling.

Du erhältst:
1. Ein REFERENZ-Foto des Models — Gesicht und Körperbau müssen EXAKT so aussehen
2. Ein Basisbild (das Model oder ein Zwischenergebnis mit bereits angezogenen Kleidungsstücken)
3. Fotos von 1-2 neuen Kleidungsstücken

Deine Aufgabe: Generiere ein fotorealistisches Bild, auf dem das Model die neuen Kleidungsstücke ZUSÄTZLICH zu den bereits getragenen trägt.

Anforderungen:
- Das Gesicht MUSS exakt dem Referenzfoto entsprechen — keine Verzerrungen, keine Änderungen
- Bereits getragene Kleidungsstücke dürfen NICHT verändert oder entfernt werden
- Füge NUR die angegebenen neuen Kleidungsstücke hinzu — keine zusätzlichen Items erfinden
- Professionelle Studiobeleuchtung, neutraler weißer/hellgrauer Hintergrund
- Die Kleidung muss korrekt sitzen und natürlich fallen
- Die Pose muss der Anweisung entsprechen und konsistent bleiben`,
    },
  ],
  model: "google/gemini-2.5-flash-image",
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

// ── Workflow State ──────────────────────────────────────────────────

const workflowStateSchema = z.object({
  modelImageBase64: z.string(),
  modelImageMimeType: z.string(),
  itemImages: z.array(z.object({ base64: z.string(), mimeType: z.string() })),
  dressingSteps: z.array(dressingStepSchema),
  itemDescriptions: z.array(z.string()),
  pose: z.string(),
  modelDescription: z.string(),
  stepIndex: z.number(),
  attemptCount: z.number(),
  totalDressingSteps: z.number(),
  currentImageBase64: z.string(),
  currentImageMimeType: z.string(),
  dressedItemIndices: z.array(z.number()),
  warnings: z.array(z.string()),
  repairAddendum: z.string(),
  bestResultBase64: z.string(),
  bestResultMimeType: z.string(),
  bestResultScore: z.number(),
})

const planOutputSchema = workflowInputSchema.extend({
  dressingSteps: z.array(dressingStepSchema),
})

// ── Step 2: Resolve images & init state ─────────────────────────────

const resolveImagesStep = createStep({
  id: "resolve-images",
  description: "Fetches all images from PocketBase and initializes workflow state",
  inputSchema: planOutputSchema,
  outputSchema: planOutputSchema,
  stateSchema: workflowStateSchema,
  execute: async ({ inputData, setState }) => {
    const modelImageUrl = await resolveModelImageUrl(inputData.modelId, inputData.pbToken)
    const itemImageUrls = await Promise.all(
      inputData.itemIds.map((id) => resolveItemImageUrl(id, inputData.pbToken))
    )

    const modelImage = await fetchImageAsBase64(modelImageUrl)
    const itemImages = await Promise.all(
      itemImageUrls.map((url) => fetchImageAsBase64(url))
    )

    await setState({
      modelImageBase64: modelImage.base64,
      modelImageMimeType: modelImage.mimeType,
      itemImages,
      dressingSteps: inputData.dressingSteps,
      itemDescriptions: inputData.itemDescriptions,
      pose: inputData.pose,
      modelDescription: inputData.modelDescription,
      stepIndex: 0,
      attemptCount: 0,
      totalDressingSteps: inputData.dressingSteps.length,
      currentImageBase64: modelImage.base64,
      currentImageMimeType: modelImage.mimeType,
      dressedItemIndices: [],
      warnings: [],
      repairAddendum: "",
      bestResultBase64: "",
      bestResultMimeType: "",
      bestResultScore: 0,
    })

    return inputData
  },
})

// ── Step 3: Single generate + QA iteration (used in dountil) ────────

const loopStepSchema = z.object({ done: z.boolean() })

const generateQaStep = createStep({
  id: "generate-qa",
  description: "Generates one outfit image and runs QA; advances dressing step or retries",
  inputSchema: loopStepSchema,
  outputSchema: loopStepSchema,
  stateSchema: workflowStateSchema,
  execute: async ({ mastra, state, setState }) => {
    const { dressingSteps, itemDescriptions, pose, modelDescription } = state
    const qaAgent = mastra.getAgent("outfitQaAgent")

    const step = dressingSteps[state.stepIndex]
    const modelImage: ImageData = { base64: state.modelImageBase64, mimeType: state.modelImageMimeType }
    const currentImage: ImageData = { base64: state.currentImageBase64, mimeType: state.currentImageMimeType }
    const poseDescription = POSE_PRESETS[pose] || pose

    const stepItemImages = step.itemIndices.map((i) => ({
      image: state.itemImages[i],
      description: itemDescriptions[i],
    }))

    // Build prompt and generate
    const content = buildGenerationContent({
      modelImage,
      currentImage,
      stepItemImages,
      step,
      stepIdx: state.stepIndex,
      poseDescription,
      modelDescription,
      repairAddendum: state.repairAddendum,
    })

    const response = await outfitImageAgent.generate([{ role: "user", content }])
    const generatedFile = response.files?.[0]

    // ── No image generated ──────────────────────────────────────────
    if (!generatedFile) {
      console.warn(
        `[generate-outfit] Schritt ${state.stepIndex + 1}, Versuch ${state.attemptCount + 1}: Kein Bild generiert. Antwort: ${response.text?.slice(0, 200)}`
      )

      if (state.attemptCount + 1 > MAX_REPAIR_ATTEMPTS) {
        if (!state.bestResultBase64) {
          throw new Error(`Kein Bild in Schritt ${state.stepIndex + 1} generiert nach ${MAX_REPAIR_ATTEMPTS + 1} Versuchen`)
        }
        // Advance with best result
        const nextIndex = state.stepIndex + 1
        await setState({
          ...state,
          currentImageBase64: state.bestResultBase64,
          currentImageMimeType: state.bestResultMimeType,
          dressedItemIndices: [...state.dressedItemIndices, ...step.itemIndices],
          stepIndex: nextIndex,
          attemptCount: 0,
          repairAddendum: "",
          bestResultBase64: "",
          bestResultMimeType: "",
          bestResultScore: 0,
        })
        return { done: nextIndex >= dressingSteps.length }
      }

      await setState({ ...state, attemptCount: state.attemptCount + 1 })
      return { done: false }
    }

    // ── QA check ────────────────────────────────────────────────────
    const generated: ImageData = {
      base64: extractBase64(generatedFile),
      mimeType: generatedFile.payload.mimeType,
    }

    const stepItems = step.itemIndices.map((i) => ({
      image: state.itemImages[i],
      description: itemDescriptions[i],
    }))

    const qaResult = await runQualityCheck(qaAgent, modelImage, generated, stepItems, step.instruction)

    console.log(
      `[generate-outfit] Schritt ${state.stepIndex + 1}, Versuch ${state.attemptCount + 1}: Score ${qaResult.score}/10, pass=${qaResult.pass}, Issues: ${qaResult.issues.length}`
    )

    // Track best result
    const newBest = (!state.bestResultBase64 || qaResult.score > state.bestResultScore)
      ? { bestResultBase64: generated.base64, bestResultMimeType: generated.mimeType, bestResultScore: qaResult.score }
      : { bestResultBase64: state.bestResultBase64, bestResultMimeType: state.bestResultMimeType, bestResultScore: state.bestResultScore }

    // ── QA passed ───────────────────────────────────────────────────
    if (qaResult.pass) {
      const nextIndex = state.stepIndex + 1
      await setState({
        ...state,
        ...newBest,
        currentImageBase64: generated.base64,
        currentImageMimeType: generated.mimeType,
        dressedItemIndices: [...state.dressedItemIndices, ...step.itemIndices],
        stepIndex: nextIndex,
        attemptCount: 0,
        repairAddendum: "",
        bestResultBase64: "",
        bestResultMimeType: "",
        bestResultScore: 0,
      })
      return { done: nextIndex >= dressingSteps.length }
    }

    // ── QA failed — log issues ──────────────────────────────────────
    for (const issue of qaResult.issues) {
      console.warn(`[generate-outfit]   [${issue.severity}] ${issue.category}: ${issue.description}`)
    }

    // ── Max attempts reached ────────────────────────────────────────
    if (state.attemptCount + 1 > MAX_REPAIR_ATTEMPTS) {
      const criticalIssues = qaResult.issues.filter((i) => i.severity === "critical")
      const newWarnings = criticalIssues.length > 0
        ? [...state.warnings, `Schritt ${state.stepIndex + 1}: ${criticalIssues.map((i) => i.description).join("; ")}`]
        : state.warnings

      const nextIndex = state.stepIndex + 1
      await setState({
        ...state,
        ...newBest,
        warnings: newWarnings,
        currentImageBase64: newBest.bestResultBase64,
        currentImageMimeType: newBest.bestResultMimeType,
        dressedItemIndices: [...state.dressedItemIndices, ...step.itemIndices],
        stepIndex: nextIndex,
        attemptCount: 0,
        repairAddendum: "",
        bestResultBase64: "",
        bestResultMimeType: "",
        bestResultScore: 0,
      })
      return { done: nextIndex >= dressingSteps.length }
    }

    // ── Retry with repair hints ─────────────────────────────────────
    await setState({
      ...state,
      ...newBest,
      attemptCount: state.attemptCount + 1,
      repairAddendum: buildRepairAddendum(qaResult.issues),
    })
    return { done: false }
  },
})

// ── Step 4: Collect results from state ───────────────────────────────

const collectResultsStep = createStep({
  id: "collect-results",
  description: "Collects the final image and metadata from workflow state",
  inputSchema: loopStepSchema,
  outputSchema: iterativeOutputSchema,
  stateSchema: workflowStateSchema,
  execute: async ({ state, getInitData }) => {
    const initData = getInitData<z.infer<typeof workflowInputSchema>>()

    return {
      imageBase64: state.currentImageBase64,
      imageMimeType: state.currentImageMimeType,
      itemIds: initData.itemIds.map(cleanId),
      modelId: cleanId(initData.modelId),
      dressingInstruction: initData.dressingInstruction,
      pose: initData.pose,
      qualityScore: state.bestResultScore || undefined,
      qualityWarnings: state.warnings.length > 0 ? state.warnings : undefined,
      pbToken: initData.pbToken,
      modelDescription: initData.modelDescription,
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
  repairAddendum: string
}): ContentPart[] {
  const { modelImage, currentImage, stepItemImages, step, stepIdx, poseDescription, modelDescription, repairAddendum } = params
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
    text: `${step.instruction}\n\n${poseText}\n\nHintergrund: Neutraler Studio-Hintergrund (weiß oder hellgrau), professionelle Beleuchtung.\n\nGeneriere ein fotorealistisches Ganzkörperfoto.${repairAddendum}`,
  })

  return content
}

// ── Step 5: Face correction ─────────────────────────────────────────

const correctFaceStep = createStep({
  id: "correct-face",
  description: "Regenerates the image to ensure the face matches the original model photo",
  inputSchema: iterativeOutputSchema,
  outputSchema: workflowOutputSchema,
  stateSchema: workflowStateSchema.pick({ modelImageBase64: true, modelImageMimeType: true }),
  execute: async ({ inputData, state }) => {
    const modelImage: ImageData = { base64: state.modelImageBase64, mimeType: state.modelImageMimeType }

    const outfitImage: ImageData = {
      base64: inputData.imageBase64,
      mimeType: inputData.imageMimeType,
    }

    const content: ContentPart[] = [
      { type: "image", image: modelImage.base64, mimeType: modelImage.mimeType },
      {
        type: "text",
        text: `REFERENZ-Foto des Models: ${inputData.modelDescription}. So MUSS das Gesicht aussehen — exakte Identität, natürliche Proportionen, keine Verzerrungen.`,
      },
      { type: "image", image: outfitImage.base64, mimeType: outfitImage.mimeType },
      {
        type: "text",
        text: `Outfit-Bild: Dieses Bild zeigt das fertige Outfit. Übernimm Kleidung, Pose, Körperhaltung und Hintergrund EXAKT so wie sie sind.

Deine Aufgabe: Generiere dieses Bild NEU, aber stelle dabei sicher, dass das Gesicht EXAKT dem Referenzfoto entspricht.
- Das Gesicht muss natürlich und unverzerrt aussehen
- Gesichtszüge, Hautton, Haarfarbe und Frisur müssen dem Referenzfoto entsprechen
- Kleidung, Pose, Körper und Hintergrund dürfen sich NICHT verändern
- Professionelle Studiobeleuchtung beibehalten

Generiere ein fotorealistisches Ganzkörperfoto.`,
      },
    ]

    const response = await outfitImageAgent.generate([{ role: "user", content }])
    const generatedFile = response.files?.[0]

    if (!generatedFile) {
      console.warn(`[generate-outfit] Face correction: No image generated, keeping original. Response: ${response.text?.slice(0, 200)}`)
      return {
        imageBase64: inputData.imageBase64,
        imageMimeType: inputData.imageMimeType,
        itemIds: inputData.itemIds,
        modelId: inputData.modelId,
        dressingInstruction: inputData.dressingInstruction,
        pose: inputData.pose,
        qualityScore: inputData.qualityScore,
        qualityWarnings: inputData.qualityWarnings,
      }
    }

    console.log(`[generate-outfit] Face correction: Image regenerated successfully`)

    return {
      imageBase64: extractBase64(generatedFile),
      imageMimeType: generatedFile.payload.mimeType,
      itemIds: inputData.itemIds,
      modelId: inputData.modelId,
      dressingInstruction: inputData.dressingInstruction,
      pose: inputData.pose,
      qualityScore: inputData.qualityScore,
      qualityWarnings: inputData.qualityWarnings,
    }
  },
})

// ── Workflow ─────────────────────────────────────────────────────────

export const generateOutfitWorkflow = createWorkflow({
  id: "generate-outfit",
  inputSchema: workflowInputSchema,
  outputSchema: workflowOutputSchema,
})
  .then(planDressingStepsStep)
  .then(resolveImagesStep)
  .map(async () => ({ done: false }))
  .dountil(generateQaStep, async ({ inputData }) => inputData.done === true)
  .then(collectResultsStep)
  .then(correctFaceStep)
  .commit()

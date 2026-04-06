import { createTool } from "@mastra/core/tools"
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
const PB_ADMIN_EMAIL = process.env.PB_ADMIN_EMAIL || "admin@test.local"
const PB_ADMIN_PASSWORD = process.env.PB_ADMIN_PASSWORD || "testpass123456"

let cachedToken: { token: string; expiresAt: number } | null = null

async function getPbAuthToken(): Promise<string> {
  if (cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.token
  }
  const resp = await fetch(
    `${PB_URL}/api/collections/_superusers/auth-with-password`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        identity: PB_ADMIN_EMAIL,
        password: PB_ADMIN_PASSWORD,
      }),
    }
  )
  if (!resp.ok) throw new Error(`PocketBase auth failed: ${resp.status}`)
  const data = await resp.json()
  // Cache token for 10 minutes
  cachedToken = { token: data.token, expiresAt: Date.now() + 10 * 60 * 1000 }
  return data.token
}

const outfitImageAgent = new Agent({
  id: "outfit-image-agent",
  name: "Outfit Image Agent",
  instructions: [
    {
      role: "system",
      content: `Du bist ein Experte für Modefotografie und virtuelles Styling.

Du erhältst ein Model-Foto und Fotos von Kleidungsstücken. Deine Aufgabe ist es, ein fotorealistisches Bild zu generieren, auf dem das Model die angegebenen Kleidungsstücke trägt.

Anforderungen an das generierte Bild:
- Das Gesicht und der Körperbau des Models müssen erhalten bleiben
- Die Kleidungsstücke müssen realistisch am Model dargestellt werden
- Professionelle Studiobeleuchtung
- Neutraler weißer oder hellgrauer Hintergrund
- Die Kleidung muss korrekt sitzen und natürlich fallen
- Die Pose muss der Anweisung entsprechen`,
    },
  ],
  model: "google/gemini-2.5-flash-image",
})

async function fetchImageAsBase64(url: string): Promise<{
  base64: string
  mimeType: string
}> {
  const response = await fetch(url)
  if (!response.ok) {
    throw new Error(`Failed to fetch image from ${url}: ${response.status}`)
  }
  const buffer = await response.arrayBuffer()
  const base64 = Buffer.from(buffer).toString("base64")
  const mimeType = response.headers.get("content-type") || "image/jpeg"
  return { base64, mimeType }
}

// Strip surrounding brackets that the agent may include from context format "[id]"
function cleanId(id: string): string {
  return id.replace(/^\[|\]$/g, "")
}

async function resolveItemImageUrl(itemId: string): Promise<string> {
  const id = cleanId(itemId)
  const token = await getPbAuthToken()
  const resp = await fetch(`${PB_URL}/api/collections/items/records/${id}`, {
    headers: { Authorization: token },
  })
  if (!resp.ok) throw new Error(`Item ${id} not found`)
  const record = await resp.json()
  return `${PB_URL}/api/files/${record.collectionId}/${record.id}/${record.image}`
}

async function resolveModelImageUrl(modelId: string): Promise<string> {
  const id = cleanId(modelId)
  const token = await getPbAuthToken()
  const resp = await fetch(`${PB_URL}/api/collections/models/records/${id}`, {
    headers: { Authorization: token },
  })
  if (!resp.ok) throw new Error(`Model ${id} not found`)
  const record = await resp.json()
  const imageFile = record.generated_image || record.face_image
  return `${PB_URL}/api/files/${record.collectionId}/${record.id}/${imageFile}`
}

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
  }),
  execute: async (inputData) => {
    // Resolve image URLs from PocketBase IDs
    const modelImageUrl = await resolveModelImageUrl(inputData.modelId)
    const itemImageUrls = await Promise.all(
      inputData.itemIds.map((id) => resolveItemImageUrl(id))
    )

    const modelImage = await fetchImageAsBase64(modelImageUrl)
    const itemImages = await Promise.all(
      itemImageUrls.map((url) => fetchImageAsBase64(url))
    )

    const poseDescription = POSE_PRESETS[inputData.pose] || inputData.pose

    const content: Array<
      | { type: "image"; image: string; mimeType: string }
      | { type: "text"; text: string }
    > = []

    content.push({
      type: "image",
      image: modelImage.base64,
      mimeType: modelImage.mimeType,
    })
    content.push({
      type: "text",
      text: "Dies ist das Model.",
    })

    for (let i = 0; i < itemImages.length; i++) {
      content.push({
        type: "image",
        image: itemImages[i].base64,
        mimeType: itemImages[i].mimeType,
      })
      content.push({
        type: "text",
        text: `Kleidungsstück ${i + 1}: ${inputData.itemDescriptions[i] || "Kleidungsstück"}`,
      })
    }

    content.push({
      type: "text",
      text: `Kleide dieses Model in die gezeigten Kleidungsstücke ein.

Ankleideanweisung: ${inputData.dressingInstruction}

Pose: ${poseDescription}

Hintergrund: Neutraler Studio-Hintergrund (weiß oder hellgrau), professionelle Beleuchtung.

Generiere ein fotorealistisches Ganzkörperfoto.`,
    })

    const response = await outfitImageAgent.generate([
      { role: "user", content },
    ])

    const generatedFile = response.files?.[0]
    if (!generatedFile) {
      throw new Error("Kein Bild wurde generiert")
    }

    const base64 =
      generatedFile.payload.base64 ??
      (typeof generatedFile.payload.data === "string"
        ? generatedFile.payload.data
        : Buffer.from(generatedFile.payload.data).toString("base64"))

    return {
      imageBase64: base64,
      imageMimeType: generatedFile.payload.mimeType,
    }
  },
  toModelOutput: (output) => {
    return {
      type: "content",
      value: [
        {
          type: "image-data",
          data: output.imageBase64,
          mimeType: output.imageMimeType,
        },
        {
          type: "text",
          text: "Outfit-Bild wurde erfolgreich generiert.",
        },
      ],
    }
  },
})

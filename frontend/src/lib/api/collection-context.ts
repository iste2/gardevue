import { getCollectionItems, getCollectionModels } from "@/lib/api/collections"
import { getItemImageUrl } from "@/lib/api/items"
import { getModelImageUrl } from "@/lib/api/models"
import type { Item, Model } from "@/lib/types"

interface ItemContext {
  id: string
  description: string
  imageUrl: string
}

interface ModelContext {
  id: string
  name: string
  gender: string
  bodyType: string
  height: number
  imageUrl: string
}

export interface CollectionContext {
  contextMessage: string
  items: Item[]
  models: Model[]
  itemContexts: ItemContext[]
  modelContexts: ModelContext[]
}

const genderLabels: Record<string, string> = {
  male: "männlich",
  female: "weiblich",
  diverse: "divers",
}
const bodyTypeLabels: Record<string, string> = {
  ectomorph: "schlank",
  mesomorph: "athletisch",
  endomorph: "kräftig",
}

export async function buildCollectionContext(
  collectionIds: string[]
): Promise<CollectionContext> {
  const itemsMap = new Map<string, Item>()
  const modelsMap = new Map<string, Model>()

  await Promise.all(
    collectionIds.map(async (collectionId) => {
      const [collectionItems, collectionModels] = await Promise.all([
        getCollectionItems(collectionId),
        getCollectionModels(collectionId),
      ])

      for (const ci of collectionItems) {
        const item = ci.expand?.item as Item | undefined
        if (item && !itemsMap.has(item.id)) {
          itemsMap.set(item.id, item)
        }
      }

      for (const cm of collectionModels) {
        const model = cm.expand?.model as Model | undefined
        if (model && !modelsMap.has(model.id)) {
          modelsMap.set(model.id, model)
        }
      }
    })
  )

  const items = Array.from(itemsMap.values())
  const models = Array.from(modelsMap.values())

  // Build compact context for the agent (no URLs — those go in tool calls)
  const itemContexts: ItemContext[] = items.map((item) => ({
    id: item.id,
    description: item.description,
    imageUrl: getItemImageUrl(item),
  }))

  const modelContexts: ModelContext[] = models.map((model) => ({
    id: model.id,
    name: model.name || "Unbenannt",
    gender: model.gender,
    bodyType: model.body_type,
    height: model.height,
    imageUrl: getModelImageUrl(model),
  }))

  // Compact context message (no URLs to save tokens)
  let contextMessage = ""

  if (items.length > 0) {
    contextMessage += "Verfügbare Kleidungsstücke:\n"
    for (const ctx of itemContexts) {
      contextMessage += `- [${ctx.id}] ${ctx.description}\n`
    }
  } else {
    contextMessage += "Keine Kleidungsstücke in den ausgewählten Collections.\n"
  }

  contextMessage += "\n"

  if (models.length > 0) {
    contextMessage += "Verfügbare Models:\n"
    for (const ctx of modelContexts) {
      const gender = genderLabels[ctx.gender] || ctx.gender
      const bodyType = bodyTypeLabels[ctx.bodyType] || ctx.bodyType
      contextMessage += `- [${ctx.id}] "${ctx.name}" (${gender}, ${bodyType}, ${ctx.height}cm)\n`
    }
  } else {
    contextMessage += "Keine Models in den ausgewählten Collections.\n"
  }

  return { contextMessage, items, models, itemContexts, modelContexts }
}

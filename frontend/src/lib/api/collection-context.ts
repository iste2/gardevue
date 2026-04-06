import pb from "@/lib/pocketbase"
import { getCollectionItems, getCollectionModels } from "@/lib/api/collections"
import { getItemImageUrl } from "@/lib/api/items"
import { getModelImageUrl } from "@/lib/api/models"
import type { Item, Model } from "@/lib/types"

export async function buildCollectionContext(collectionIds: string[]): Promise<{
  contextMessage: string
  items: Item[]
  models: Model[]
}> {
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

  let contextMessage = ""

  if (items.length > 0) {
    contextMessage += "Verfügbare Kleidungsstücke:\n"
    for (const item of items) {
      const imageUrl = getItemImageUrl(item)
      contextMessage += `- [ID: ${item.id}] ${item.description} (Bild: ${imageUrl})\n`
    }
  } else {
    contextMessage += "Keine Kleidungsstücke in den ausgewählten Collections.\n"
  }

  contextMessage += "\n"

  if (models.length > 0) {
    contextMessage += "Verfügbare Models:\n"
    for (const model of models) {
      const imageUrl = getModelImageUrl(model)
      const gender = genderLabels[model.gender] || model.gender
      const bodyType = bodyTypeLabels[model.body_type] || model.body_type
      const name = model.name ? `"${model.name}" ` : ""
      contextMessage += `- [ID: ${model.id}] ${name}(${gender}, ${bodyType}, ${model.height}cm) (Bild: ${imageUrl})\n`
    }
  } else {
    contextMessage += "Keine Models in den ausgewählten Collections.\n"
  }

  return { contextMessage, items, models }
}

import pb from "@/lib/pocketbase"
import type { Outfit, OutfitGeneration } from "@/lib/types"

// ── Outfits ────────────────────────────────────────────────────────────────

export function getOutfits(userId: string) {
  return pb.collection("outfits").getFullList<Outfit>({
    filter: `owner = "${userId}"`,
    sort: "-created",
  })
}

export function getOutfit(id: string) {
  return pb.collection("outfits").getOne<Outfit>(id, {
    expand: "items,model,generation",
  })
}

export function createOutfit(data: FormData) {
  return pb.collection("outfits").create<Outfit>(data)
}

export function deleteOutfit(id: string) {
  return pb.collection("outfits").delete(id)
}

export function getOutfitImageUrl(outfit: Outfit, thumb?: string) {
  return pb.files.getURL(outfit, outfit.image, thumb ? { thumb } : undefined)
}

export function getSavedOutfits(userId: string) {
  return pb.collection("outfits").getFullList<Outfit>({
    filter: `owner = "${userId}" && saved = true`,
    sort: "-created",
  })
}

export function getPublicOutfits() {
  return pb.collection("outfits").getFullList<Outfit>({
    filter: `public = true`,
    sort: "-created",
    expand: "owner",
  })
}

export function toggleOutfitSaved(id: string, saved: boolean) {
  return pb.collection("outfits").update<Outfit>(id, { saved })
}

export function toggleOutfitPublic(id: string, isPublic: boolean) {
  return pb.collection("outfits").update<Outfit>(id, { public: isPublic })
}

export function getGenerationOutfits(generationId: string) {
  return pb.collection("outfits").getFullList<Outfit>({
    filter: `generation = "${generationId}"`,
    sort: "created",
  })
}

// ── Generations ────────────────────────────────────────────────────────────

export function getGenerations(userId: string) {
  return pb.collection("outfit_generations").getFullList<OutfitGeneration>({
    filter: `owner = "${userId}"`,
    sort: "-created",
    expand: "collection_refs",
  })
}

export function createGeneration(data: {
  prompt: string
  collection_refs: string[]
  outfit_count: number
  owner: string
}) {
  return pb.collection("outfit_generations").create<OutfitGeneration>(data)
}

import pb from "@/lib/pocketbase"
import type { Outfit } from "@/lib/types"

export function getOutfits(userId: string) {
  return pb.collection("outfits").getFullList<Outfit>({
    filter: `owner = "${userId}"`,
    sort: "-created",
  })
}

export function getOutfit(id: string) {
  return pb.collection("outfits").getOne<Outfit>(id)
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

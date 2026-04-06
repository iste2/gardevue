import pb from "@/lib/pocketbase"
import type { Item } from "@/lib/types"

export function getItems(userId: string) {
  return pb.collection("items").getFullList<Item>({
    filter: `owner = "${userId}"`,
    sort: "-created",
  })
}

export function getItem(id: string) {
  return pb.collection("items").getOne<Item>(id)
}

export function createItem(data: FormData) {
  return pb.collection("items").create<Item>(data)
}

export function updateItem(id: string, data: FormData) {
  return pb.collection("items").update<Item>(id, data)
}

export function deleteItem(id: string) {
  return pb.collection("items").delete(id)
}

export function getPublicItems() {
  return pb.collection("items").getFullList<Item>({
    filter: "public = true",
    expand: "owner",
    sort: "-created",
  })
}

export function getItemImageUrl(item: Item, thumb?: string) {
  return pb.files.getURL(item, item.image, thumb ? { thumb } : undefined)
}

import pb from "@/lib/pocketbase"
import type { Collection, CollectionItem } from "@/lib/types"

export function getCollections(userId: string) {
  return pb.collection("collections").getFullList<Collection>({
    filter: `owner = "${userId}"`,
    sort: "-created",
  })
}

export function getCollection(id: string) {
  return pb.collection("collections").getOne<Collection>(id)
}

export function createCollection(data: { name: string; owner: string }) {
  return pb.collection("collections").create<Collection>(data)
}

export function updateCollection(id: string, data: { name: string }) {
  return pb.collection("collections").update<Collection>(id, data)
}

export function deleteCollection(id: string) {
  return pb.collection("collections").delete(id)
}

export function getCollectionItems(collectionId: string) {
  return pb.collection("collection_items").getFullList<CollectionItem>({
    filter: `collection_ref = "${collectionId}"`,
    expand: "item",
  })
}

export function addItemToCollection(
  collectionId: string,
  itemId: string
) {
  return pb.collection("collection_items").create<CollectionItem>({
    collection_ref: collectionId,
    item: itemId,
  })
}

export function removeItemFromCollection(id: string) {
  return pb.collection("collection_items").delete(id)
}

import pb from "@/lib/pocketbase"
import type { Model } from "@/lib/types"

export function getModels(userId: string) {
  return pb.collection("models").getFullList<Model>({
    filter: `owner = "${userId}"`,
    sort: "-created",
  })
}

export function getModel(id: string) {
  return pb.collection("models").getOne<Model>(id)
}

export function createModel(data: FormData) {
  return pb.collection("models").create<Model>(data)
}

export function updateModel(id: string, data: FormData) {
  return pb.collection("models").update<Model>(id, data)
}

export function deleteModel(id: string) {
  return pb.collection("models").delete(id)
}

export function getPublicModels() {
  return pb.collection("models").getFullList<Model>({
    filter: "public = true",
    expand: "owner",
    sort: "-created",
  })
}

export function getModelImageUrl(model: Model, thumb?: string) {
  const filename = model.generated_image || model.face_image
  return pb.files.getURL(model, filename, thumb ? { thumb } : undefined)
}

export function getModelFaceImageUrl(model: Model, thumb?: string) {
  return pb.files.getURL(model, model.face_image, thumb ? { thumb } : undefined)
}

export function getModelStudioFaceImageUrl(model: Model, thumb?: string) {
  return pb.files.getURL(model, model.studio_face_image, thumb ? { thumb } : undefined)
}

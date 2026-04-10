import { type RecordModel } from "pocketbase"

export interface Item extends RecordModel {
  image: string
  description: string
  owner: string
  public: boolean
}

export interface Collection extends RecordModel {
  name: string
  owner: string
}

export interface CollectionItem extends RecordModel {
  collection_ref: string
  item: string
}

export interface Model extends RecordModel {
  face_image: string
  generated_image: string
  studio_face_image: string
  gender: "male" | "female" | "diverse"
  body_type: "ectomorph" | "mesomorph" | "endomorph"
  height: number
  name: string
  owner: string
  public: boolean
}

export interface CollectionModel extends RecordModel {
  collection_ref: string
  model: string
}

export interface Outfit extends RecordModel {
  items: string[]
  model: string
  dressing_instruction: string
  pose: string
  image: string
  owner: string
  generation: string
  saved: boolean
  public: boolean
}

export interface OutfitGeneration extends RecordModel {
  prompt: string
  collection_refs: string[]
  outfit_count: number
  owner: string
}

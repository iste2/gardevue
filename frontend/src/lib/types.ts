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

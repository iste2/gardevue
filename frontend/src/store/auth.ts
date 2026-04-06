import { atom } from "jotai"
import type { RecordModel } from "pocketbase"

import pb from "@/lib/pocketbase"

export const currentUserAtom = atom<RecordModel | null>(
  pb.authStore.record ?? null
)

export const authIsReadyAtom = atom<boolean>(pb.authStore.isValid)

export const isAuthenticatedAtom = atom((get) => {
  const user = get(currentUserAtom)
  return user !== null && pb.authStore.isValid
})

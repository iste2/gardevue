import { useSetAtom } from "jotai"
import { useEffect } from "react"

import pb from "@/lib/pocketbase"
import { authIsReadyAtom, currentUserAtom } from "@/store/auth"

export function AuthSync() {
  const setCurrentUser = useSetAtom(currentUserAtom)
  const setAuthIsReady = useSetAtom(authIsReadyAtom)

  useEffect(() => {
    const unsubscribe = pb.authStore.onChange((_token, record) => {
      setCurrentUser(record)
      setAuthIsReady(pb.authStore.isValid)
    })

    return unsubscribe
  }, [setCurrentUser, setAuthIsReady])

  return null
}

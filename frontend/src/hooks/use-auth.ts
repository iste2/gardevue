import { useAtom, useAtomValue } from "jotai"
import { useCallback } from "react"

import pb from "@/lib/pocketbase"
import {
  authIsReadyAtom,
  currentUserAtom,
  isAuthenticatedAtom,
} from "@/store/auth"

export function useAuth() {
  const [currentUser, setCurrentUser] = useAtom(currentUserAtom)
  const [, setAuthIsReady] = useAtom(authIsReadyAtom)
  const isAuthenticated = useAtomValue(isAuthenticatedAtom)

  const login = useCallback(
    async (email: string, password: string) => {
      const result = await pb
        .collection("users")
        .authWithPassword(email, password)
      setCurrentUser(result.record)
      setAuthIsReady(true)
    },
    [setCurrentUser, setAuthIsReady]
  )

  const logout = useCallback(() => {
    pb.authStore.clear()
    setCurrentUser(null)
    setAuthIsReady(false)
  }, [setCurrentUser, setAuthIsReady])

  const refreshAuth = useCallback(async () => {
    try {
      const result = await pb.collection("users").authRefresh()
      setCurrentUser(result.record)
      setAuthIsReady(true)
    } catch {
      logout()
    }
  }, [setCurrentUser, setAuthIsReady, logout])

  return { currentUser, isAuthenticated, login, logout, refreshAuth }
}

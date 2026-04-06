import { useAtomValue } from "jotai"
import { Navigate, Outlet, useLocation } from "react-router"

import { authIsReadyAtom, isAuthenticatedAtom } from "@/store/auth"

export function ProtectedRoute() {
  const isAuthenticated = useAtomValue(isAuthenticatedAtom)
  const authIsReady = useAtomValue(authIsReadyAtom)
  const location = useLocation()

  if (!authIsReady || !isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />
  }

  return <Outlet />
}

import { Outlet, useLocation } from "react-router"

import { AppHeader } from "./app-header"

export function AppLayout() {
  const location = useLocation()

  return (
    <div className="min-h-svh bg-background">
      <AppHeader />
      <main className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
        <div key={location.pathname} className="animate-in fade-in duration-300">
          <Outlet />
        </div>
      </main>
    </div>
  )
}

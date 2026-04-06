import { BrowserRouter, Routes, Route } from "react-router"

import { AuthSync } from "@/components/auth/auth-sync"
import { LoginPage } from "@/components/auth/login-page"
import { ProtectedRoute } from "@/components/auth/protected-route"
import HomePage from "@/pages/home"

export function App() {
  return (
    <BrowserRouter>
      <AuthSync />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<HomePage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App

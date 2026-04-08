import { BrowserRouter, Navigate, Routes, Route } from "react-router"

import { AuthSync } from "@/components/auth/auth-sync"
import { LoginPage } from "@/components/auth/login-page"
import { AppLayout } from "@/components/layout/app-layout"
import { ProtectedRoute } from "@/components/auth/protected-route"
import BrowsePage from "@/pages/browse"
import CollectionDetailPage from "@/pages/collection-detail"
import CollectionsPage from "@/pages/collections"
import ItemDetailPage from "@/pages/item-detail"
import ModelDetailPage from "@/pages/model-detail"
import ModelsPage from "@/pages/models"
import OutfitDetailPage from "@/pages/outfit-detail"
import OutfitsPage from "@/pages/outfits"
import StilberaterPage from "@/pages/stilberater"
import WardrobePage from "@/pages/wardrobe"

export function App() {
  return (
    <BrowserRouter>
      <AuthSync />
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<Navigate to="/wardrobe" replace />} />
            <Route path="/wardrobe" element={<WardrobePage />} />
            <Route path="/wardrobe/:id" element={<ItemDetailPage />} />
            <Route path="/models" element={<ModelsPage />} />
            <Route path="/models/:id" element={<ModelDetailPage />} />
            <Route path="/collections" element={<CollectionsPage />} />
            <Route path="/collections/:id" element={<CollectionDetailPage />} />
            <Route path="/outfits" element={<OutfitsPage />} />
            <Route path="/outfits/:id" element={<OutfitDetailPage />} />
            <Route path="/browse" element={<BrowsePage />} />
            <Route path="/stilberater" element={<StilberaterPage />} />
          </Route>
        </Route>
      </Routes>
    </BrowserRouter>
  )
}

export default App

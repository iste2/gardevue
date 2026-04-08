import { useState } from "react"
import { useNavigate } from "react-router"
import { FolderPlus, Globe } from "lucide-react"

import { usePublicItems } from "@/hooks/use-items"
import { usePublicModels } from "@/hooks/use-models"
import { usePublicOutfits } from "@/hooks/use-outfits"
import { getItemImageUrl } from "@/lib/api/items"
import { getModelImageUrl } from "@/lib/api/models"
import { getOutfitImageUrl } from "@/lib/api/outfits"
import type { Item, Model, Outfit } from "@/lib/types"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Spinner } from "@/components/ui/spinner"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty"
import { AddToCollectionDialog } from "@/components/collections/add-to-collection-dialog"

type Tab = "items" | "models" | "outfits"

const genderLabels: Record<string, string> = {
  male: "Männlich",
  female: "Weiblich",
  diverse: "Divers",
}

const bodyTypeLabels: Record<string, string> = {
  ectomorph: "Ectomorph",
  mesomorph: "Mesomorph",
  endomorph: "Endomorph",
}

export default function BrowsePage() {
  const { data: items, isLoading: itemsLoading } = usePublicItems()
  const { data: models, isLoading: modelsLoading } = usePublicModels()
  const { data: outfits, isLoading: outfitsLoading } = usePublicOutfits()
  const [tab, setTab] = useState<Tab>("items")
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)
  const navigate = useNavigate()

  function handleAddItemToCollection(itemId: string) {
    setSelectedItemId(itemId)
    setSelectedModelId(null)
    setDialogOpen(true)
  }

  function handleAddModelToCollection(modelId: string) {
    setSelectedModelId(modelId)
    setSelectedItemId(null)
    setDialogOpen(true)
  }

  const isLoading =
    tab === "items"
      ? itemsLoading
      : tab === "models"
        ? modelsLoading
        : outfitsLoading

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner className="size-8" />
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Entdecken</h1>

      <div className="flex gap-1 rounded-lg bg-muted p-1">
        <button
          className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            tab === "items"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setTab("items")}
        >
          Items
        </button>
        <button
          className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            tab === "models"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setTab("models")}
        >
          Models
        </button>
        <button
          className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
            tab === "outfits"
              ? "bg-background text-foreground shadow-sm"
              : "text-muted-foreground hover:text-foreground"
          }`}
          onClick={() => setTab("outfits")}
        >
          Outfits
        </button>
      </div>

      {tab === "items" && (
        <>
          {!items || items.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Globe />
                  </EmptyMedia>
                  <EmptyTitle>Keine öffentlichen Items</EmptyTitle>
                  <EmptyDescription>
                    Es gibt noch keine öffentlichen Items zum Entdecken.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {items.map((item: Item) => (
                <Card key={item.id} size="sm" className="gap-0 py-0">
                  <AspectRatio ratio={3 / 4}>
                    <img
                      src={getItemImageUrl(item, "300x400")}
                      alt={item.description || "Item"}
                      className="h-full w-full object-cover"
                    />
                  </AspectRatio>
                  <CardContent className="flex flex-col gap-1 p-3">
                    <p className="line-clamp-2 text-sm">
                      {item.description || "Keine Beschreibung"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(item as Item & { expand?: { owner?: { name?: string; email?: string } } }).expand?.owner?.name
                        ?? (item as Item & { expand?: { owner?: { name?: string; email?: string } } }).expand?.owner?.email
                        ?? "Unbekannt"}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-1 w-full"
                      onClick={() => handleAddItemToCollection(item.id)}
                    >
                      <FolderPlus className="mr-2 size-4" />
                      Zu Collection
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "models" && (
        <>
          {!models || models.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Globe />
                  </EmptyMedia>
                  <EmptyTitle>Keine öffentlichen Models</EmptyTitle>
                  <EmptyDescription>
                    Es gibt noch keine öffentlichen Models zum Entdecken.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {models.map((model: Model) => (
                <Card key={model.id} size="sm" className="gap-0 py-0">
                  <AspectRatio ratio={3 / 4}>
                    <img
                      src={getModelImageUrl(model, "300x400")}
                      alt={model.name || "Model"}
                      className="h-full w-full object-cover"
                    />
                  </AspectRatio>
                  <CardContent className="flex flex-col gap-1 p-3">
                    <p className="line-clamp-1 text-sm font-medium">
                      {model.name || "Unbenannt"}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      <Badge variant="secondary" className="text-xs">
                        {genderLabels[model.gender] ?? model.gender}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {bodyTypeLabels[model.body_type] ?? model.body_type}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {(model as Model & { expand?: { owner?: { name?: string; email?: string } } }).expand?.owner?.name
                        ?? (model as Model & { expand?: { owner?: { name?: string; email?: string } } }).expand?.owner?.email
                        ?? "Unbekannt"}
                    </p>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="mt-1 w-full"
                      onClick={() => handleAddModelToCollection(model.id)}
                    >
                      <FolderPlus className="mr-2 size-4" />
                      Zu Collection
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "outfits" && (
        <>
          {!outfits || outfits.length === 0 ? (
            <div className="flex flex-1 items-center justify-center">
              <Empty>
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Globe />
                  </EmptyMedia>
                  <EmptyTitle>Keine öffentlichen Outfits</EmptyTitle>
                  <EmptyDescription>
                    Es gibt noch keine öffentlichen Outfits zum Entdecken.
                  </EmptyDescription>
                </EmptyHeader>
              </Empty>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {outfits.map((outfit: Outfit) => (
                <Card
                  key={outfit.id}
                  size="sm"
                  className="cursor-pointer gap-0 py-0"
                  onClick={() => navigate(`/outfits/${outfit.id}`)}
                >
                  <AspectRatio ratio={3 / 4}>
                    <img
                      src={getOutfitImageUrl(outfit, "300x400")}
                      alt="Outfit"
                      className="h-full w-full object-cover"
                    />
                  </AspectRatio>
                  <CardContent className="flex flex-col gap-1 p-3">
                    <p className="line-clamp-2 text-sm">
                      {outfit.dressing_instruction || "Outfit"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {(outfit as Outfit & { expand?: { owner?: { name?: string; email?: string } } }).expand?.owner?.name
                        ?? (outfit as Outfit & { expand?: { owner?: { name?: string; email?: string } } }).expand?.owner?.email
                        ?? "Unbekannt"}
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </>
      )}

      {(selectedItemId || selectedModelId) && (
        <AddToCollectionDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          itemId={selectedItemId ?? undefined}
          modelId={selectedModelId ?? undefined}
        />
      )}
    </div>
  )
}

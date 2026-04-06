import { useState } from "react"
import { FolderPlus, Globe } from "lucide-react"

import { usePublicItems } from "@/hooks/use-items"
import { getItemImageUrl } from "@/lib/api/items"
import type { Item } from "@/lib/types"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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

export default function BrowsePage() {
  const { data: items, isLoading } = usePublicItems()
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  function handleAddToCollection(itemId: string) {
    setSelectedItemId(itemId)
    setDialogOpen(true)
  }

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner className="size-8" />
      </div>
    )
  }

  if (!items || items.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center p-4">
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
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4">
      <h1 className="text-2xl font-bold tracking-tight">Entdecken</h1>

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
                onClick={() => handleAddToCollection(item.id)}
              >
                <FolderPlus className="mr-2 size-4" />
                Zu Collection
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {selectedItemId && (
        <AddToCollectionDialog
          open={dialogOpen}
          onOpenChange={setDialogOpen}
          itemId={selectedItemId}
        />
      )}
    </div>
  )
}

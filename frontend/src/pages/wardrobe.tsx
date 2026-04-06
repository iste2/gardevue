import { useState } from "react"
import { useNavigate } from "react-router"
import { PlusIcon, ShirtIcon } from "lucide-react"

import { ItemFormDialog } from "@/components/items/item-form-dialog"
import { ItemGrid } from "@/components/items/item-grid"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/hooks/use-auth"
import { useItems } from "@/hooks/use-items"

export default function WardrobePage() {
  const { currentUser } = useAuth()
  const { data: items, isLoading } = useItems(currentUser?.id ?? "")
  const navigate = useNavigate()
  const [dialogOpen, setDialogOpen] = useState(false)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Kleiderschrank</h1>
        <Button onClick={() => setDialogOpen(true)}>
          <PlusIcon />
          Item hinzufügen
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner className="size-6" />
        </div>
      ) : items && items.length > 0 ? (
        <ItemGrid
          items={items}
          onItemClick={(item) => navigate(`/wardrobe/${item.id}`)}
        />
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <ShirtIcon />
            </EmptyMedia>
            <EmptyTitle>Noch keine Items</EmptyTitle>
            <EmptyDescription>
              Füge dein erstes Kleidungsstück hinzu, um deinen Kleiderschrank zu
              füllen.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <ItemFormDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}

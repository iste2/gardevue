import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { ArrowLeftIcon, EditIcon, FolderPlusIcon, Trash2Icon } from "lucide-react"

import { AddToCollectionDialog } from "@/components/collections/add-to-collection-dialog"
import { DeleteItemDialog } from "@/components/items/delete-item-dialog"
import { ItemFormDialog } from "@/components/items/item-form-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useItem } from "@/hooks/use-items"
import { getItemImageUrl } from "@/lib/api/items"

export default function ItemDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: item, isLoading } = useItem(id ?? "")
  const navigate = useNavigate()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [collectionOpen, setCollectionOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner className="size-6" />
      </div>
    )
  }

  if (!item) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Item nicht gefunden.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/wardrobe")}
        >
          <ArrowLeftIcon />
          Zurück zum Kleiderschrank
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="overflow-hidden rounded-xl">
          <img
            src={getItemImageUrl(item)}
            alt={item.description}
            className="h-auto w-full object-cover"
          />
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-start gap-2">
            {item.public && <Badge>Öffentlich</Badge>}
          </div>

          <p className="text-base">{item.description}</p>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <EditIcon />
              Bearbeiten
            </Button>
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2Icon />
              Löschen
            </Button>
            <Button
              variant="outline"
              onClick={() => setCollectionOpen(true)}
            >
              <FolderPlusIcon />
              Zu Collection hinzufügen
            </Button>
          </div>
        </div>
      </div>

      <ItemFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        item={item}
      />

      <DeleteItemDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        itemId={item.id}
        onDeleted={() => navigate("/wardrobe")}
      />

      <AddToCollectionDialog
        open={collectionOpen}
        onOpenChange={setCollectionOpen}
        itemId={item.id}
      />
    </div>
  )
}

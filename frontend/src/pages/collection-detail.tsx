import { useState } from "react"
import { useParams, useNavigate, Link } from "react-router"
import {
  ArrowLeftIcon,
  PencilIcon,
  Trash2Icon,
  XIcon,
  PackageIcon,
} from "lucide-react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyMedia,
} from "@/components/ui/empty"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { ItemCard } from "@/components/items/item-card"
import { CollectionFormDialog } from "@/components/collections/collection-form-dialog"
import {
  useCollection,
  useCollectionItems,
  useDeleteCollection,
  useRemoveFromCollection,
} from "@/hooks/use-collections"
import type { Item } from "@/lib/types"

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: collection, isLoading: collectionLoading } = useCollection(
    id ?? ""
  )
  const { data: collectionItems, isLoading: itemsLoading } =
    useCollectionItems(id ?? "")
  const deleteCollection = useDeleteCollection()
  const removeFromCollection = useRemoveFromCollection()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const items =
    collectionItems
      ?.map((ci) => ci.expand?.item as Item)
      .filter(Boolean) ?? []

  const handleDelete = async () => {
    if (!id) return
    try {
      await deleteCollection.mutateAsync(id)
      toast.success("Collection gelöscht")
      navigate("/collections")
    } catch {
      toast.error("Fehler beim Löschen")
    }
  }

  const handleRemoveItem = async (collectionItemId: string) => {
    try {
      await removeFromCollection.mutateAsync(collectionItemId)
      toast.success("Item entfernt")
    } catch {
      toast.error("Fehler beim Entfernen")
    }
  }

  if (collectionLoading || itemsLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4">
      <div className="flex flex-col gap-4">
        <Link
          to="/collections"
          className="flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon className="size-4" />
          Collections
        </Link>

        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">{collection?.name}</h1>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setEditOpen(true)}
            >
              <PencilIcon className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="icon-sm"
              onClick={() => setDeleteOpen(true)}
            >
              <Trash2Icon className="size-4" />
            </Button>
          </div>
        </div>
      </div>

      {items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PackageIcon />
            </EmptyMedia>
            <EmptyTitle>Keine Items</EmptyTitle>
            <EmptyDescription>
              Diese Collection enthält noch keine Items.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {collectionItems?.map((ci) => {
            const item = ci.expand?.item as Item | undefined
            if (!item) return null
            return (
              <div key={ci.id} className="group relative">
                <ItemCard item={item} />
                <Button
                  variant="destructive"
                  size="icon-sm"
                  className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100"
                  onClick={() => handleRemoveItem(ci.id)}
                >
                  <XIcon className="size-4" />
                </Button>
              </div>
            )
          })}
        </div>
      )}

      {collection && (
        <CollectionFormDialog
          open={editOpen}
          onOpenChange={setEditOpen}
          collection={collection}
        />
      )}

      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Collection löschen?</AlertDialogTitle>
            <AlertDialogDescription>
              Die Collection &quot;{collection?.name}&quot; wird unwiderruflich
              gelöscht. Die enthaltenen Items bleiben erhalten.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Abbrechen</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleDelete}
            >
              Löschen
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}

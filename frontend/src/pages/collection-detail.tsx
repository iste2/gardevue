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
import { ModelCard } from "@/components/models/model-card"
import { CollectionFormDialog } from "@/components/collections/collection-form-dialog"
import {
  useCollection,
  useCollectionItems,
  useCollectionModels,
  useDeleteCollection,
  useRemoveFromCollection,
  useRemoveModelFromCollection,
} from "@/hooks/use-collections"
import type { Item, Model } from "@/lib/types"

export default function CollectionDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { data: collection, isLoading: collectionLoading } = useCollection(
    id ?? ""
  )
  const { data: collectionItems, isLoading: itemsLoading } =
    useCollectionItems(id ?? "")
  const { data: collectionModels, isLoading: modelsLoading } =
    useCollectionModels(id ?? "")
  const deleteCollection = useDeleteCollection()
  const removeFromCollection = useRemoveFromCollection()
  const removeModelFromCollection = useRemoveModelFromCollection()

  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)

  const items =
    collectionItems
      ?.map((ci) => ci.expand?.item as Item)
      .filter(Boolean) ?? []

  const models =
    collectionModels
      ?.map((cm) => cm.expand?.model as Model)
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

  const handleRemoveModel = async (collectionModelId: string) => {
    try {
      await removeModelFromCollection.mutateAsync(collectionModelId)
      toast.success("Model entfernt")
    } catch {
      toast.error("Fehler beim Entfernen")
    }
  }

  if (collectionLoading || itemsLoading || modelsLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner />
      </div>
    )
  }

  const isEmpty = items.length === 0 && models.length === 0

  return (
    <div className="flex flex-1 flex-col gap-6">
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

      {isEmpty ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PackageIcon />
            </EmptyMedia>
            <EmptyTitle>Keine Inhalte</EmptyTitle>
            <EmptyDescription>
              Diese Collection enthält noch keine Items oder Models.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="flex flex-col gap-6">
          {items.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Items</h2>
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
            </div>
          )}

          {models.length > 0 && (
            <div className="flex flex-col gap-3">
              <h2 className="text-lg font-semibold">Models</h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {collectionModels?.map((cm) => {
                  const model = cm.expand?.model as Model | undefined
                  if (!model) return null
                  return (
                    <div key={cm.id} className="group relative">
                      <ModelCard model={model} />
                      <Button
                        variant="destructive"
                        size="icon-sm"
                        className="absolute top-2 right-2 opacity-0 transition-opacity group-hover:opacity-100"
                        onClick={() => handleRemoveModel(cm.id)}
                      >
                        <XIcon className="size-4" />
                      </Button>
                    </div>
                  )
                })}
              </div>
            </div>
          )}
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
              gelöscht. Die enthaltenen Items und Models bleiben erhalten.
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

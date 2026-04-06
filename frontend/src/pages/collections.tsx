import { useState } from "react"
import { useNavigate } from "react-router"
import { PlusIcon, FolderIcon } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
  EmptyMedia,
} from "@/components/ui/empty"
import { CollectionCard } from "@/components/collections/collection-card"
import { CollectionFormDialog } from "@/components/collections/collection-form-dialog"
import { useAuth } from "@/hooks/use-auth"
import { useCollections } from "@/hooks/use-collections"

export default function CollectionsPage() {
  const { currentUser } = useAuth()
  const { data: collections, isLoading } = useCollections(
    currentUser?.id ?? ""
  )
  const navigate = useNavigate()
  const [formOpen, setFormOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner />
      </div>
    )
  }

  return (
    <div className="flex flex-1 flex-col gap-6 p-4">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Collections</h1>
        <Button size="sm" onClick={() => setFormOpen(true)}>
          <PlusIcon className="size-4" />
          Neue Collection
        </Button>
      </div>

      {collections?.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <FolderIcon />
            </EmptyMedia>
            <EmptyTitle>Keine Collections</EmptyTitle>
            <EmptyDescription>
              Erstelle deine erste Collection, um Items zu organisieren.
            </EmptyDescription>
          </EmptyHeader>
          <Button size="sm" onClick={() => setFormOpen(true)}>
            <PlusIcon className="size-4" />
            Neue Collection
          </Button>
        </Empty>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {collections?.map((collection) => (
            <CollectionCard
              key={collection.id}
              collection={collection}
              onClick={() => navigate(`/collections/${collection.id}`)}
            />
          ))}
        </div>
      )}

      <CollectionFormDialog open={formOpen} onOpenChange={setFormOpen} />
    </div>
  )
}

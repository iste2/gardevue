import { toast } from "sonner"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Command,
  CommandInput,
  CommandList,
  CommandItem,
  CommandEmpty,
} from "@/components/ui/command"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/hooks/use-auth"
import {
  useCollections,
  useAddToCollection,
  useAddModelToCollection,
} from "@/hooks/use-collections"

interface AddToCollectionDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemId?: string
  modelId?: string
}

export function AddToCollectionDialog({
  open,
  onOpenChange,
  itemId,
  modelId,
}: AddToCollectionDialogProps) {
  const { currentUser } = useAuth()
  const { data: collections, isLoading } = useCollections(currentUser?.id ?? "")
  const addItemToCollection = useAddToCollection()
  const addModelToCollection = useAddModelToCollection()

  const handleSelect = async (collectionId: string, collectionName: string) => {
    try {
      if (modelId) {
        await addModelToCollection.mutateAsync({
          collectionId,
          modelId,
        })
      } else if (itemId) {
        await addItemToCollection.mutateAsync({
          collectionId,
          itemId,
        })
      }
      toast.success(`Zu ${collectionName} hinzugefügt`)
      onOpenChange(false)
    } catch {
      toast.error("Fehler beim Hinzufügen")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Zu Collection hinzufügen</DialogTitle>
        </DialogHeader>
        {isLoading ? (
          <div className="flex justify-center py-6">
            <Spinner />
          </div>
        ) : (
          <Command>
            <CommandInput placeholder="Collection suchen..." />
            <CommandList>
              <CommandEmpty>
                {collections?.length === 0
                  ? "Erstelle zuerst eine Collection"
                  : "Keine Collection gefunden"}
              </CommandEmpty>
              {collections?.map((collection) => (
                <CommandItem
                  key={collection.id}
                  value={collection.name}
                  onSelect={() =>
                    handleSelect(collection.id, collection.name)
                  }
                >
                  {collection.name}
                </CommandItem>
              ))}
            </CommandList>
          </Command>
        )}
      </DialogContent>
    </Dialog>
  )
}

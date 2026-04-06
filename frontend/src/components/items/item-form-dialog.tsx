import { toast } from "sonner"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { useAuth } from "@/hooks/use-auth"
import { useCreateItem, useUpdateItem } from "@/hooks/use-items"
import { getItemImageUrl } from "@/lib/api/items"
import type { Item } from "@/lib/types"

import { ItemForm } from "./item-form"

interface ItemFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  item?: Item
}

export function ItemFormDialog({ open, onOpenChange, item }: ItemFormDialogProps) {
  const { currentUser } = useAuth()
  const createItem = useCreateItem()
  const updateItem = useUpdateItem()

  const isEdit = !!item
  const isSubmitting = createItem.isPending || updateItem.isPending

  function handleSubmit(data: FormData) {
    if (!currentUser) return

    data.append("owner", currentUser.id)

    if (isEdit) {
      updateItem.mutate(
        { id: item.id, data },
        {
          onSuccess: () => {
            toast.success("Item aktualisiert")
            onOpenChange(false)
          },
          onError: () => {
            toast.error("Fehler beim Aktualisieren")
          },
        }
      )
    } else {
      createItem.mutate(data, {
        onSuccess: () => {
          toast.success("Item erstellt")
          onOpenChange(false)
        },
        onError: () => {
          toast.error("Fehler beim Erstellen")
        },
      })
    }
  }

  const defaultValues = isEdit
    ? {
        description: item.description,
        public: item.public,
        imageUrl: getItemImageUrl(item),
      }
    : undefined

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Item bearbeiten" : "Neues Item"}
          </DialogTitle>
        </DialogHeader>
        <ItemForm
          defaultValues={defaultValues}
          onSubmit={handleSubmit}
          isSubmitting={isSubmitting}
        />
      </DialogContent>
    </Dialog>
  )
}

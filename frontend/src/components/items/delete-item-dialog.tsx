import { toast } from "sonner"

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
import { useDeleteItem } from "@/hooks/use-items"

interface DeleteItemDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  itemId: string
  onDeleted?: () => void
}

export function DeleteItemDialog({
  open,
  onOpenChange,
  itemId,
  onDeleted,
}: DeleteItemDialogProps) {
  const deleteItem = useDeleteItem()

  function handleDelete() {
    deleteItem.mutate(itemId, {
      onSuccess: () => {
        toast.success("Item gelöscht")
        onOpenChange(false)
        onDeleted?.()
      },
      onError: () => {
        toast.error("Fehler beim Löschen")
      },
    })
  }

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Item löschen?</AlertDialogTitle>
          <AlertDialogDescription>
            Möchtest du dieses Item wirklich löschen? Diese Aktion kann nicht
            rückgängig gemacht werden.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Abbrechen</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteItem.isPending}
          >
            {deleteItem.isPending ? "Löschen..." : "Löschen"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

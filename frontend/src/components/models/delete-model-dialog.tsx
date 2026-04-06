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
import { useDeleteModel } from "@/hooks/use-models"

interface DeleteModelDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  modelId: string
  onDeleted?: () => void
}

export function DeleteModelDialog({
  open,
  onOpenChange,
  modelId,
  onDeleted,
}: DeleteModelDialogProps) {
  const deleteModel = useDeleteModel()

  function handleDelete() {
    deleteModel.mutate(modelId, {
      onSuccess: () => {
        toast.success("Model gelöscht")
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
          <AlertDialogTitle>Model löschen?</AlertDialogTitle>
          <AlertDialogDescription>
            Möchtest du dieses Model wirklich löschen? Diese Aktion kann nicht
            rückgängig gemacht werden.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Abbrechen</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            onClick={handleDelete}
            disabled={deleteModel.isPending}
          >
            {deleteModel.isPending ? "Löschen..." : "Löschen"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}

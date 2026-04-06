import { useEffect } from "react"
import { useForm, Controller } from "react-hook-form"
import { zodResolver } from "@hookform/resolvers/zod"
import { z } from "zod"
import { toast } from "sonner"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Field, FieldLabel, FieldError } from "@/components/ui/field"
import { useAuth } from "@/hooks/use-auth"
import {
  useCreateCollection,
  useUpdateCollection,
} from "@/hooks/use-collections"
import type { Collection } from "@/lib/types"

const collectionSchema = z.object({
  name: z
    .string()
    .min(1, "Name ist erforderlich")
    .max(200, "Name darf maximal 200 Zeichen lang sein"),
})

type CollectionFormValues = z.infer<typeof collectionSchema>

interface CollectionFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  collection?: Collection
}

export function CollectionFormDialog({
  open,
  onOpenChange,
  collection,
}: CollectionFormDialogProps) {
  const { currentUser } = useAuth()
  const createCollection = useCreateCollection()
  const updateCollection = useUpdateCollection()

  const isEdit = !!collection

  const {
    control,
    handleSubmit,
    reset,
    formState: { isSubmitting },
  } = useForm<CollectionFormValues>({
    resolver: zodResolver(collectionSchema),
    defaultValues: {
      name: collection?.name ?? "",
    },
  })

  useEffect(() => {
    if (open) {
      reset({ name: collection?.name ?? "" })
    }
  }, [open, collection, reset])

  const onSubmit = async (values: CollectionFormValues) => {
    try {
      if (isEdit && collection) {
        await updateCollection.mutateAsync({
          id: collection.id,
          data: { name: values.name },
        })
        toast.success("Collection aktualisiert")
      } else {
        await createCollection.mutateAsync({
          name: values.name,
          owner: currentUser!.id,
        })
        toast.success("Collection erstellt")
      }
      onOpenChange(false)
    } catch {
      toast.error("Fehler beim Speichern")
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>
            {isEdit ? "Collection bearbeiten" : "Neue Collection"}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4">
          <Controller
            name="name"
            control={control}
            render={({ field, fieldState }) => (
              <Field data-invalid={!!fieldState.error || undefined}>
                <FieldLabel>Name</FieldLabel>
                <Input
                  placeholder="z.B. Sommer-Outfits"
                  {...field}
                />
                <FieldError>{fieldState.error?.message}</FieldError>
              </Field>
            )}
          />
          <DialogFooter>
            <Button type="submit" disabled={isSubmitting}>
              {isEdit ? "Speichern" : "Erstellen"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

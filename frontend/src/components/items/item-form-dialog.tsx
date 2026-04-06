import { useCallback, useState } from "react"
import { toast } from "sonner"

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/hooks/use-auth"
import { useCreateItem, useUpdateItem } from "@/hooks/use-items"
import { enhanceItem, type EnhanceItemResult } from "@/lib/api/enhance-item"
import { getItemImageUrl } from "@/lib/api/items"
import type { Item } from "@/lib/types"

import { AiResultPreview } from "./ai-result-preview"
import { ItemForm } from "./item-form"

type WizardStep = "form" | "ai-loading" | "ai-result"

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

  const [step, setStep] = useState<WizardStep>("form")
  const [aiResult, setAiResult] = useState<EnhanceItemResult | null>(null)
  const [formPublic, setFormPublic] = useState(false)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setStep("form")
      setAiResult(null)
    }
    onOpenChange(nextOpen)
  }

  function handleSubmit(data: FormData) {
    if (!currentUser) return

    data.append("owner", currentUser.id)

    if (isEdit) {
      updateItem.mutate(
        { id: item.id, data },
        {
          onSuccess: () => {
            toast.success("Item aktualisiert")
            handleOpenChange(false)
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
          handleOpenChange(false)
        },
        onError: () => {
          toast.error("Fehler beim Erstellen")
        },
      })
    }
  }

  const handleAiEnhance = useCallback(
    async (data: FormData) => {
      const imageFile = data.get("image") as File | null
      const description = data.get("description") as string
      const isPublic = data.get("public") === "true"

      if (!imageFile) return

      setFormPublic(isPublic)
      setStep("ai-loading")

      try {
        const result = await enhanceItem(imageFile, description)
        setAiResult(result)
        setStep("ai-result")
      } catch {
        toast.error("KI-Optimierung fehlgeschlagen")
        setStep("form")
      }
    },
    []
  )

  function handleAcceptAiResult() {
    if (!aiResult) return

    const formData = new FormData()
    formData.append("image", aiResult.imageFile)
    formData.append("description", aiResult.description)
    formData.append("public", String(formPublic))
    handleSubmit(formData)
  }

  const dialogTitle =
    step === "ai-loading"
      ? "KI-Optimierung"
      : step === "ai-result"
        ? "KI-Ergebnis"
        : isEdit
          ? "Item bearbeiten"
          : "Neues Item"

  const defaultValues = isEdit
    ? {
        description: item.description,
        public: item.public,
        imageUrl: getItemImageUrl(item),
      }
    : undefined

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
        </DialogHeader>

        {step === "form" && (
          <ItemForm
            defaultValues={defaultValues}
            onSubmit={handleSubmit}
            onAiEnhance={isEdit ? undefined : handleAiEnhance}
            isSubmitting={isSubmitting}
          />
        )}

        {step === "ai-loading" && (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <Spinner className="size-8" />
            <p className="text-sm text-muted-foreground">
              KI optimiert dein Kleidungsstück...
            </p>
          </div>
        )}

        {step === "ai-result" && aiResult && (
          <AiResultPreview
            imageFile={aiResult.imageFile}
            description={aiResult.description}
            onAccept={handleAcceptAiResult}
            onBack={() => setStep("form")}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

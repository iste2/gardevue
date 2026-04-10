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
import { useCreateModel, useUpdateModel } from "@/hooks/use-models"
import { generateModel, type GenerateModelResult } from "@/lib/api/generate-model"
import { getModelFaceImageUrl } from "@/lib/api/models"
import type { Model } from "@/lib/types"

import { AiModelResultPreview } from "./ai-model-result-preview"
import { ModelForm } from "./model-form"

type WizardStep = "form" | "ai-loading" | "ai-result"

interface ModelFormDialogProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  model?: Model
}

export function ModelFormDialog({ open, onOpenChange, model }: ModelFormDialogProps) {
  const { currentUser } = useAuth()
  const createModel = useCreateModel()
  const updateModel = useUpdateModel()

  const isEdit = !!model
  const isSubmitting = createModel.isPending || updateModel.isPending

  const [step, setStep] = useState<WizardStep>("form")
  const [aiResult, setAiResult] = useState<GenerateModelResult | null>(null)
  const [pendingFormData, setPendingFormData] = useState<FormData | null>(null)

  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen) {
      setStep("form")
      setAiResult(null)
      setPendingFormData(null)
    }
    onOpenChange(nextOpen)
  }

  function handleSubmit(data: FormData) {
    if (!currentUser) return

    data.append("owner", currentUser.id)

    if (isEdit) {
      updateModel.mutate(
        { id: model.id, data },
        {
          onSuccess: () => {
            toast.success("Model aktualisiert")
            handleOpenChange(false)
          },
          onError: () => {
            toast.error("Fehler beim Aktualisieren")
          },
        }
      )
    } else {
      createModel.mutate(data, {
        onSuccess: () => {
          toast.success("Model erstellt")
          handleOpenChange(false)
        },
        onError: () => {
          toast.error("Fehler beim Erstellen")
        },
      })
    }
  }

  const handleAiGenerate = useCallback(
    async (data: FormData) => {
      const faceImage = data.get("face_image") as File | null
      const gender = data.get("gender") as string
      const bodyType = data.get("body_type") as string
      const height = Number(data.get("height"))

      if (!faceImage) return

      setPendingFormData(data)
      setStep("ai-loading")

      try {
        const result = await generateModel(faceImage, gender, bodyType, height)
        setAiResult(result)
        setStep("ai-result")
      } catch {
        toast.error("KI-Generierung fehlgeschlagen")
        setStep("form")
      }
    },
    []
  )

  function handleAcceptAiResult() {
    if (!aiResult || !pendingFormData) return

    const formData = new FormData()
    formData.append("face_image", pendingFormData.get("face_image") as File)
    formData.append("generated_image", aiResult.generatedImageFile)
    formData.append("studio_face_image", aiResult.studioFaceImageFile)
    formData.append("name", pendingFormData.get("name") as string)
    formData.append("gender", pendingFormData.get("gender") as string)
    formData.append("body_type", pendingFormData.get("body_type") as string)
    formData.append("height", pendingFormData.get("height") as string)
    formData.append("public", pendingFormData.get("public") as string)
    handleSubmit(formData)
  }

  const dialogTitle =
    step === "ai-loading"
      ? "KI-Generierung"
      : step === "ai-result"
        ? "KI-Ergebnis"
        : isEdit
          ? "Model bearbeiten"
          : "Neues Model"

  const defaultValues = isEdit
    ? {
        name: model.name,
        gender: model.gender,
        body_type: model.body_type,
        height: model.height,
        public: model.public,
        faceImageUrl: getModelFaceImageUrl(model),
      }
    : undefined

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
        </DialogHeader>

        {step === "form" && (
          <ModelForm
            defaultValues={defaultValues}
            onSubmit={handleSubmit}
            onAiGenerate={isEdit ? undefined : handleAiGenerate}
            isSubmitting={isSubmitting}
          />
        )}

        {step === "ai-loading" && (
          <div className="flex flex-col items-center justify-center gap-3 py-12">
            <Spinner className="size-8" />
            <p className="text-sm text-muted-foreground">
              KI generiert dein Ganzkörper- und Porträtfoto...
            </p>
          </div>
        )}

        {step === "ai-result" && aiResult && (
          <AiModelResultPreview
            imageFile={aiResult.generatedImageFile}
            studioFaceImageFile={aiResult.studioFaceImageFile}
            onAccept={handleAcceptAiResult}
            onBack={() => setStep("form")}
            isSubmitting={isSubmitting}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}

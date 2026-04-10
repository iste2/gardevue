import { useState } from "react"
import { useNavigate, useParams } from "react-router"
import { ArrowLeftIcon, EditIcon, FolderPlusIcon, Trash2Icon } from "lucide-react"

import { AddToCollectionDialog } from "@/components/collections/add-to-collection-dialog"
import { DeleteModelDialog } from "@/components/models/delete-model-dialog"
import { ModelFormDialog } from "@/components/models/model-form-dialog"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useModel } from "@/hooks/use-models"
import { getModelImageUrl, getModelFaceImageUrl, getModelStudioFaceImageUrl } from "@/lib/api/models"

const genderLabels: Record<string, string> = {
  male: "Männlich",
  female: "Weiblich",
  diverse: "Divers",
}

const bodyTypeLabels: Record<string, string> = {
  ectomorph: "Ectomorph (schlank)",
  mesomorph: "Mesomorph (athletisch)",
  endomorph: "Endomorph (kräftig)",
}

export default function ModelDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: model, isLoading } = useModel(id ?? "")
  const navigate = useNavigate()
  const [editOpen, setEditOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [collectionOpen, setCollectionOpen] = useState(false)

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner className="size-6" />
      </div>
    )
  }

  if (!model) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Model nicht gefunden.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/models")}
        >
          <ArrowLeftIcon />
          Zurück zu Models
        </Button>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <div className="overflow-hidden rounded-xl">
            <img
              src={getModelImageUrl(model)}
              alt={model.name || "Model"}
              className="h-auto w-full object-cover"
            />
          </div>
          {model.generated_image && (
            <div className="flex gap-4">
              <div className="overflow-hidden rounded-lg">
                <p className="mb-1 text-xs text-muted-foreground">Originales Gesichtsfoto</p>
                <img
                  src={getModelFaceImageUrl(model, "150x150")}
                  alt="Gesichtsfoto"
                  className="h-24 w-24 rounded-lg object-cover"
                />
              </div>
              {model.studio_face_image && (
                <div className="overflow-hidden rounded-lg">
                  <p className="mb-1 text-xs text-muted-foreground">Studio-Porträt</p>
                  <img
                    src={getModelStudioFaceImageUrl(model, "150x150")}
                    alt="Studio-Porträt"
                    className="h-24 w-24 rounded-lg object-cover"
                  />
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <h2 className="text-xl font-semibold">
            {model.name || "Unbenannt"}
          </h2>

          <div className="flex flex-wrap items-start gap-2">
            {model.public && <Badge>Öffentlich</Badge>}
            <Badge variant="secondary">
              {genderLabels[model.gender] ?? model.gender}
            </Badge>
            <Badge variant="secondary">
              {bodyTypeLabels[model.body_type] ?? model.body_type}
            </Badge>
            <Badge variant="secondary">{model.height} cm</Badge>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => setEditOpen(true)}>
              <EditIcon />
              Bearbeiten
            </Button>
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2Icon />
              Löschen
            </Button>
            <Button
              variant="outline"
              onClick={() => setCollectionOpen(true)}
            >
              <FolderPlusIcon />
              Zu Collection hinzufügen
            </Button>
          </div>
        </div>
      </div>

      <ModelFormDialog
        open={editOpen}
        onOpenChange={setEditOpen}
        model={model}
      />

      <DeleteModelDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        modelId={model.id}
        onDeleted={() => navigate("/models")}
      />

      <AddToCollectionDialog
        open={collectionOpen}
        onOpenChange={setCollectionOpen}
        modelId={model.id}
      />
    </div>
  )
}

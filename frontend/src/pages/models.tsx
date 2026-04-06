import { useState } from "react"
import { useNavigate } from "react-router"
import { PersonStandingIcon, PlusIcon } from "lucide-react"

import { ModelFormDialog } from "@/components/models/model-form-dialog"
import { ModelGrid } from "@/components/models/model-grid"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/hooks/use-auth"
import { useModels } from "@/hooks/use-models"

export default function ModelsPage() {
  const { currentUser } = useAuth()
  const { data: models, isLoading } = useModels(currentUser?.id ?? "")
  const navigate = useNavigate()
  const [dialogOpen, setDialogOpen] = useState(false)

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Models</h1>
        <Button onClick={() => setDialogOpen(true)}>
          <PlusIcon />
          Model hinzufügen
        </Button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner className="size-6" />
        </div>
      ) : models && models.length > 0 ? (
        <ModelGrid
          models={models}
          onModelClick={(model) => navigate(`/models/${model.id}`)}
        />
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <PersonStandingIcon />
            </EmptyMedia>
            <EmptyTitle>Noch keine Models</EmptyTitle>
            <EmptyDescription>
              Erstelle dein erstes Model, um virtuelle Outfits zu generieren.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}

      <ModelFormDialog open={dialogOpen} onOpenChange={setDialogOpen} />
    </div>
  )
}

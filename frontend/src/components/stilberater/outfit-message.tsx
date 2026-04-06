import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Save } from "lucide-react"
import { toast } from "sonner"
import { useAuth } from "@/hooks/use-auth"
import { useCreateOutfit } from "@/hooks/use-outfits"

interface OutfitMessageProps {
  imageBase64: string
  imageMimeType: string
  dressingInstruction?: string
  pose?: string
  itemIds?: string[]
  modelId?: string
}

export function OutfitMessage({
  imageBase64,
  imageMimeType,
  dressingInstruction,
  pose,
  itemIds,
  modelId,
}: OutfitMessageProps) {
  const { currentUser } = useAuth()
  const createOutfit = useCreateOutfit()

  const handleSave = async () => {
    if (!currentUser || !modelId) {
      toast.error("Outfit kann nicht gespeichert werden")
      return
    }

    try {
      const byteString = atob(imageBase64)
      const ab = new ArrayBuffer(byteString.length)
      const ia = new Uint8Array(ab)
      for (let i = 0; i < byteString.length; i++) {
        ia[i] = byteString.charCodeAt(i)
      }
      const ext = imageMimeType.includes("png") ? "png" : "jpg"
      const file = new File([ab], `outfit.${ext}`, { type: imageMimeType })

      const formData = new FormData()
      formData.append("image", file)
      formData.append("model", modelId)
      formData.append("owner", currentUser.id)
      if (dressingInstruction) {
        formData.append("dressing_instruction", dressingInstruction)
      }
      if (pose) {
        formData.append("pose", pose)
      }
      if (itemIds) {
        for (const id of itemIds) {
          formData.append("items", id)
        }
      }

      await createOutfit.mutateAsync(formData)
      toast.success("Outfit gespeichert!")
    } catch {
      toast.error("Fehler beim Speichern")
    }
  }

  return (
    <Card className="mt-2 overflow-hidden">
      <CardContent className="p-0">
        <img
          src={`data:${imageMimeType};base64,${imageBase64}`}
          alt="Generiertes Outfit"
          className="w-full max-w-md"
        />
        <div className="space-y-2 p-4">
          {dressingInstruction && (
            <div>
              <p className="text-xs font-medium text-muted-foreground">
                Ankleideanweisung
              </p>
              <p className="text-sm">{dressingInstruction}</p>
            </div>
          )}
          {pose && (
            <div>
              <p className="text-xs font-medium text-muted-foreground">Pose</p>
              <p className="text-sm">{pose}</p>
            </div>
          )}
          <Button
            size="sm"
            onClick={handleSave}
            disabled={createOutfit.isPending}
            className="gap-2"
          >
            <Save className="size-4" />
            Outfit speichern
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

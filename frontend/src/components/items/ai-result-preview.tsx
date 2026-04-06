import { useMemo } from "react"

import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Button } from "@/components/ui/button"

interface AiResultPreviewProps {
  imageFile: File
  description: string
  onAccept: () => void
  onBack: () => void
  isSubmitting: boolean
}

export function AiResultPreview({
  imageFile,
  description,
  onAccept,
  onBack,
  isSubmitting,
}: AiResultPreviewProps) {
  const previewUrl = useMemo(
    () => URL.createObjectURL(imageFile),
    [imageFile]
  )

  return (
    <div className="flex flex-col gap-4">
      <AspectRatio ratio={3 / 4}>
        <img
          src={previewUrl}
          alt="KI-generiertes Produktfoto"
          className="absolute inset-0 h-full w-full rounded-lg object-cover"
        />
      </AspectRatio>

      <div className="rounded-lg border border-border bg-muted/50 p-3">
        <p className="text-sm font-medium text-muted-foreground">
          KI-Beschreibung
        </p>
        <p className="mt-1 text-sm">{description}</p>
      </div>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="outline"
          className="flex-1"
          onClick={onBack}
          disabled={isSubmitting}
        >
          Zurück
        </Button>
        <Button
          type="button"
          className="flex-1"
          onClick={onAccept}
          disabled={isSubmitting}
        >
          {isSubmitting ? "Speichern..." : "Übernehmen"}
        </Button>
      </div>
    </div>
  )
}

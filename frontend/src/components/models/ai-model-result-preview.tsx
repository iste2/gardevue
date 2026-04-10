import { useMemo } from "react"

import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Button } from "@/components/ui/button"

interface AiModelResultPreviewProps {
  imageFile: File
  studioFaceImageFile: File
  onAccept: () => void
  onBack: () => void
  isSubmitting: boolean
}

export function AiModelResultPreview({
  imageFile,
  studioFaceImageFile,
  onAccept,
  onBack,
  isSubmitting,
}: AiModelResultPreviewProps) {
  const previewUrl = useMemo(
    () => URL.createObjectURL(imageFile),
    [imageFile]
  )
  const studioFaceUrl = useMemo(
    () => URL.createObjectURL(studioFaceImageFile),
    [studioFaceImageFile]
  )

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-4">
        <div className="flex-1">
          <AspectRatio ratio={3 / 4}>
            <img
              src={previewUrl}
              alt="KI-generiertes Ganzkörperfoto"
              className="absolute inset-0 h-full w-full rounded-lg object-cover"
            />
          </AspectRatio>
          <p className="mt-1 text-center text-xs text-muted-foreground">Ganzkörperfoto</p>
        </div>
        <div className="w-28 shrink-0">
          <AspectRatio ratio={3 / 4}>
            <img
              src={studioFaceUrl}
              alt="KI-generiertes Studio-Porträt"
              className="absolute inset-0 h-full w-full rounded-lg object-cover"
            />
          </AspectRatio>
          <p className="mt-1 text-center text-xs text-muted-foreground">Studio-Porträt</p>
        </div>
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

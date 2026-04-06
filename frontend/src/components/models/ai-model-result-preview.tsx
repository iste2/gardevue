import { useMemo } from "react"

import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Button } from "@/components/ui/button"

interface AiModelResultPreviewProps {
  imageFile: File
  onAccept: () => void
  onBack: () => void
  isSubmitting: boolean
}

export function AiModelResultPreview({
  imageFile,
  onAccept,
  onBack,
  isSubmitting,
}: AiModelResultPreviewProps) {
  const previewUrl = useMemo(
    () => URL.createObjectURL(imageFile),
    [imageFile]
  )

  return (
    <div className="flex flex-col gap-4">
      <AspectRatio ratio={3 / 4}>
        <img
          src={previewUrl}
          alt="KI-generiertes Ganzkörperfoto"
          className="absolute inset-0 h-full w-full rounded-lg object-cover"
        />
      </AspectRatio>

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

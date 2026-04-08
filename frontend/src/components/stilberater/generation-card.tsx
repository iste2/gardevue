import { Badge } from "@/components/ui/badge"
import { useGenerationOutfits } from "@/hooks/use-outfits"
import { OutfitCard, OutfitCardSkeleton } from "./outfit-card"
import type { OutfitGeneration, Collection } from "@/lib/types"

interface GenerationCardProps {
  generation: OutfitGeneration
  /** Number of outfits still loading (for active generation) */
  pendingCount?: number
}

export function GenerationCard({
  generation,
  pendingCount = 0,
}: GenerationCardProps) {
  const { data: outfits } = useGenerationOutfits(generation.id)

  const collections = (
    generation.expand?.collection_refs ?? []
  ) as Collection[]

  const timestamp = new Date(generation.created).toLocaleString("de-DE", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

  return (
    <div className="rounded-lg border bg-card p-4">
      {/* Header */}
      <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
        <p className="text-sm font-medium">"{generation.prompt}"</p>
        <div className="flex shrink-0 items-center gap-2">
          {collections.map((c) => (
            <Badge key={c.id} variant="secondary" className="text-xs">
              {c.name}
            </Badge>
          ))}
          <span className="text-xs text-muted-foreground">{timestamp}</span>
        </div>
      </div>

      {/* Outfit row */}
      <div className="flex gap-3 overflow-x-auto pb-2">
        {(outfits ?? []).map((outfit) => (
          <OutfitCard key={outfit.id} outfit={outfit} />
        ))}
        {Array.from({ length: pendingCount }).map((_, i) => (
          <OutfitCardSkeleton key={`skeleton-${i}`} index={i} />
        ))}
      </div>
    </div>
  )
}

import { Sparkles } from "lucide-react"
import {
  Empty,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
  EmptyDescription,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { useGenerations } from "@/hooks/use-outfits"
import { GenerationCard } from "./generation-card"
import type { OutfitGeneration } from "@/lib/types"

interface GenerationListProps {
  userId: string
  /** Currently active generation (being streamed) */
  activeGeneration?: OutfitGeneration | null
  /** Number of outfits still pending for the active generation */
  pendingCount?: number
}

export function GenerationList({
  userId,
  activeGeneration,
  pendingCount = 0,
}: GenerationListProps) {
  const { data: generations, isLoading } = useGenerations(userId)

  if (isLoading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Spinner className="size-8" />
      </div>
    )
  }

  const hasContent =
    activeGeneration || (generations && generations.length > 0)

  if (!hasContent) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Sparkles />
            </EmptyMedia>
            <EmptyTitle>Noch keine Outfits generiert</EmptyTitle>
            <EmptyDescription>
              Wähle Collections aus, gib einen Prompt ein und lass dir
              Outfit-Vorschläge generieren!
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Active generation (being streamed) — show at top */}
      {activeGeneration && (
        <GenerationCard
          generation={activeGeneration}
          pendingCount={pendingCount}
        />
      )}

      {/* Past generations */}
      {(generations ?? [])
        .filter((g) => g.id !== activeGeneration?.id)
        .map((generation) => (
          <GenerationCard key={generation.id} generation={generation} />
        ))}
    </div>
  )
}

import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Heart } from "lucide-react"
import { getOutfitImageUrl } from "@/lib/api/outfits"
import { useToggleOutfitSaved } from "@/hooks/use-outfits"
import type { Outfit } from "@/lib/types"
import { useNavigate } from "react-router"
import { cn } from "@/lib/utils"

interface OutfitCardProps {
  outfit: Outfit
}

export function OutfitCard({ outfit }: OutfitCardProps) {
  const navigate = useNavigate()
  const toggleSaved = useToggleOutfitSaved()

  return (
    <Card
      className="w-48 shrink-0 cursor-pointer gap-0 overflow-hidden py-0 transition-shadow hover:shadow-md"
      onClick={() => navigate(`/outfits/${outfit.id}`)}
    >
      <div className="relative aspect-[3/4]">
        <img
          src={getOutfitImageUrl(outfit, "300x400")}
          alt="Generiertes Outfit"
          className="h-full w-full object-cover"
        />
      </div>
      <CardContent className="flex items-center justify-between p-2">
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={(e) => {
            e.stopPropagation()
            toggleSaved.mutate({ id: outfit.id, saved: !outfit.saved })
          }}
          disabled={toggleSaved.isPending}
        >
          <Heart
            className={cn(
              "size-4",
              outfit.saved && "fill-red-500 text-red-500"
            )}
          />
        </Button>
        <span className="text-xs text-muted-foreground">
          {outfit.dressing_instruction?.slice(0, 30)}
          {(outfit.dressing_instruction?.length ?? 0) > 30 ? "..." : ""}
        </span>
      </CardContent>
    </Card>
  )
}

interface OutfitCardSkeletonProps {
  index?: number
}

export function OutfitCardSkeleton({ index = 0 }: OutfitCardSkeletonProps) {
  return (
    <Card className="w-48 shrink-0 gap-0 overflow-hidden py-0">
      <div className="aspect-[3/4] animate-pulse bg-muted" style={{ animationDelay: `${index * 200}ms` }} />
      <CardContent className="p-2">
        <div className="h-4 w-20 animate-pulse rounded bg-muted" />
      </CardContent>
    </Card>
  )
}

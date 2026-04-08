import { useNavigate } from "react-router"
import { Heart } from "lucide-react"

import { Card, CardContent } from "@/components/ui/card"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/hooks/use-auth"
import { useSavedOutfits } from "@/hooks/use-outfits"
import { getOutfitImageUrl } from "@/lib/api/outfits"
import type { Outfit } from "@/lib/types"

export default function OutfitsPage() {
  const { currentUser } = useAuth()
  const { data: outfits, isLoading } = useSavedOutfits(currentUser?.id ?? "")
  const navigate = useNavigate()

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Outfits</h1>

      {isLoading ? (
        <div className="flex items-center justify-center py-12">
          <Spinner className="size-6" />
        </div>
      ) : outfits && outfits.length > 0 ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {outfits.map((outfit: Outfit) => (
            <Card
              key={outfit.id}
              size="sm"
              className="cursor-pointer gap-0 overflow-hidden py-0 transition-all hover:-translate-y-0.5 hover:shadow-md"
              onClick={() => navigate(`/outfits/${outfit.id}`)}
            >
              <AspectRatio ratio={3 / 4}>
                <img
                  src={getOutfitImageUrl(outfit, "300x400")}
                  alt="Outfit"
                  className="h-full w-full object-cover transition-transform group-hover:scale-[1.02]"
                />
              </AspectRatio>
              <CardContent className="flex flex-col gap-1 p-3">
                <p className="line-clamp-2 text-sm">
                  {outfit.dressing_instruction || "Outfit"}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Heart />
            </EmptyMedia>
            <EmptyTitle>Noch keine gespeicherten Outfits</EmptyTitle>
            <EmptyDescription>
              Generiere Outfits im Stilberater und markiere deine Favoriten mit
              dem Herz-Icon.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      )}
    </div>
  )
}

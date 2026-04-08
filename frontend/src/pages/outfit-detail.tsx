import { useParams, useNavigate } from "react-router"
import { ArrowLeftIcon, Globe, Heart } from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Spinner } from "@/components/ui/spinner"
import { useOutfit, useToggleOutfitSaved, useToggleOutfitPublic } from "@/hooks/use-outfits"
import { getOutfitImageUrl } from "@/lib/api/outfits"
import { getItemImageUrl } from "@/lib/api/items"
import { getModelImageUrl } from "@/lib/api/models"
import type { Item, Model } from "@/lib/types"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

export default function OutfitDetailPage() {
  const { id } = useParams<{ id: string }>()
  const { data: outfit, isLoading } = useOutfit(id ?? "")
  const navigate = useNavigate()
  const toggleSaved = useToggleOutfitSaved()
  const togglePublic = useToggleOutfitPublic()

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Spinner className="size-6" />
      </div>
    )
  }

  if (!outfit) {
    return (
      <div className="py-12 text-center text-muted-foreground">
        Outfit nicht gefunden.
      </div>
    )
  }

  const expandedItems = (outfit.expand?.items ?? []) as Item[]
  const expandedModel = outfit.expand?.model as Model | undefined

  const handleTogglePublic = async () => {
    try {
      await togglePublic.mutateAsync({
        id: outfit.id,
        isPublic: !outfit.public,
      })
    } catch {
      toast.error(
        "Outfit kann nicht öffentlich gemacht werden. Alle verknüpften Items und das Model müssen öffentlich sein."
      )
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate("/outfits")}
        >
          <ArrowLeftIcon />
          Zurück zu Outfits
        </Button>
      </div>

      <div className="flex items-start justify-between">
        <h1 className="text-2xl font-bold">Outfit</h1>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={() =>
              toggleSaved.mutate({
                id: outfit.id,
                saved: !outfit.saved,
              })
            }
            disabled={toggleSaved.isPending}
          >
            <Heart
              className={cn(
                "size-4",
                outfit.saved && "fill-red-500 text-red-500"
              )}
            />
            {outfit.saved ? "Gespeichert" : "Speichern"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="gap-2"
            onClick={handleTogglePublic}
            disabled={togglePublic.isPending}
          >
            <Globe
              className={cn(
                "size-4",
                outfit.public && "text-green-500"
              )}
            />
            {outfit.public ? "Öffentlich" : "Privat"}
          </Button>
        </div>
      </div>

      {/* Outfit Image */}
      <div className="max-w-lg">
        <img
          src={getOutfitImageUrl(outfit)}
          alt="Generiertes Outfit"
          className="w-full rounded-lg"
        />
      </div>

      {/* Dressing Instruction & Pose */}
      {(outfit.dressing_instruction || outfit.pose) && (
        <div className="space-y-2">
          {outfit.dressing_instruction && (
            <div>
              <p className="text-sm font-medium text-muted-foreground">
                Ankleideanweisung
              </p>
              <p className="text-sm">{outfit.dressing_instruction}</p>
            </div>
          )}
          {outfit.pose && (
            <div>
              <p className="text-sm font-medium text-muted-foreground">Pose</p>
              <Badge variant="secondary">{outfit.pose}</Badge>
            </div>
          )}
        </div>
      )}

      {/* Linked Items */}
      {expandedItems.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Kleidungsstücke</h2>
          <div className="grid grid-cols-3 gap-3 sm:grid-cols-4 lg:grid-cols-6">
            {expandedItems.map((item) => (
              <Card
                key={item.id}
                size="sm"
                className="cursor-pointer gap-0 overflow-hidden py-0"
                onClick={() => navigate(`/wardrobe/${item.id}`)}
              >
                <AspectRatio ratio={3 / 4}>
                  <img
                    src={getItemImageUrl(item, "150x200")}
                    alt={item.description}
                    className="h-full w-full object-cover"
                  />
                </AspectRatio>
                <CardContent className="p-2">
                  <p className="line-clamp-1 text-xs">{item.description}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* Linked Model */}
      {expandedModel && (
        <div className="space-y-3">
          <h2 className="text-lg font-semibold">Model</h2>
          <Card
            size="sm"
            className="inline-flex w-32 cursor-pointer gap-0 overflow-hidden py-0"
            onClick={() => navigate(`/models/${expandedModel.id}`)}
          >
            <AspectRatio ratio={3 / 4}>
              <img
                src={getModelImageUrl(expandedModel, "150x200")}
                alt={expandedModel.name}
                className="h-full w-full object-cover"
              />
            </AspectRatio>
            <CardContent className="p-2">
              <p className="text-xs font-medium">{expandedModel.name}</p>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  )
}

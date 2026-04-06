import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { useCollectionItems, useCollectionModels } from "@/hooks/use-collections"
import { getItemImageUrl } from "@/lib/api/items"
import { getModelImageUrl } from "@/lib/api/models"
import type { Item, Model } from "@/lib/types"
import { Shirt, User } from "lucide-react"

interface CollectionPreviewProps {
  collectionIds: string[]
}

export function CollectionPreview({ collectionIds }: CollectionPreviewProps) {
  if (collectionIds.length === 0) return null

  return (
    <div className="flex flex-wrap items-center gap-3 border-b px-4 py-2">
      {collectionIds.map((id) => (
        <CollectionThumbnails key={id} collectionId={id} />
      ))}
    </div>
  )
}

function CollectionThumbnails({ collectionId }: { collectionId: string }) {
  const { data: collectionItems } = useCollectionItems(collectionId)
  const { data: collectionModels } = useCollectionModels(collectionId)

  const items = (collectionItems ?? [])
    .map((ci) => ci.expand?.item as Item | undefined)
    .filter(Boolean) as Item[]

  const models = (collectionModels ?? [])
    .map((cm) => cm.expand?.model as Model | undefined)
    .filter(Boolean) as Model[]

  if (items.length === 0 && models.length === 0) return null

  return (
    <div className="flex items-center gap-2">
      {items.length > 0 && (
        <div className="flex items-center gap-1">
          <Shirt className="size-3 text-muted-foreground" />
          <div className="flex -space-x-1.5">
            {items.slice(0, 5).map((item) => (
              <Tooltip key={item.id}>
                <TooltipTrigger asChild>
                  <img
                    src={getItemImageUrl(item, "40x40")}
                    alt={item.description}
                    className="size-7 rounded-full border-2 border-background object-cover"
                  />
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  {item.description}
                </TooltipContent>
              </Tooltip>
            ))}
            {items.length > 5 && (
              <span className="flex size-7 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-medium">
                +{items.length - 5}
              </span>
            )}
          </div>
          <span className="text-xs text-muted-foreground">{items.length}</span>
        </div>
      )}
      {models.length > 0 && (
        <div className="flex items-center gap-1">
          <User className="size-3 text-muted-foreground" />
          <div className="flex -space-x-1.5">
            {models.slice(0, 3).map((model) => (
              <Tooltip key={model.id}>
                <TooltipTrigger asChild>
                  <img
                    src={getModelImageUrl(model, "40x40")}
                    alt={model.name}
                    className="size-7 rounded-full border-2 border-background object-cover"
                  />
                </TooltipTrigger>
                <TooltipContent side="bottom" className="text-xs">
                  {model.name}
                </TooltipContent>
              </Tooltip>
            ))}
          </div>
          <span className="text-xs text-muted-foreground">{models.length}</span>
        </div>
      )}
    </div>
  )
}

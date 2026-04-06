import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { getItemImageUrl } from "@/lib/api/items"
import type { Item } from "@/lib/types"

interface ItemCardProps {
  item: Item
  onClick?: () => void
}

export function ItemCard({ item, onClick }: ItemCardProps) {
  return (
    <Card
      className="group cursor-pointer overflow-hidden p-0 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
      onClick={onClick}
    >
      <div className="relative overflow-hidden">
        <AspectRatio ratio={3 / 4}>
          <img
            src={getItemImageUrl(item, "300x400")}
            alt={item.description}
            className="absolute inset-0 h-full w-full rounded-t-xl object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </AspectRatio>
        {item.public && (
          <Badge className="absolute top-2 right-2">Öffentlich</Badge>
        )}
      </div>
      <div className="px-3 py-2">
        <p className="line-clamp-2 text-sm">{item.description}</p>
      </div>
    </Card>
  )
}

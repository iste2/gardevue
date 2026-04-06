import { Card, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"
import type { Collection } from "@/lib/types"

interface CollectionCardProps {
  collection: Collection
  itemCount?: number
  onClick?: () => void
}

export function CollectionCard({
  collection,
  itemCount,
  onClick,
}: CollectionCardProps) {
  return (
    <Card
      size="sm"
      className="cursor-pointer transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:bg-accent"
      onClick={onClick}
    >
      <CardHeader>
        <CardTitle>{collection.name}</CardTitle>
        {itemCount !== undefined && (
          <CardDescription>
            {itemCount} {itemCount === 1 ? "Item" : "Items"}
          </CardDescription>
        )}
      </CardHeader>
    </Card>
  )
}

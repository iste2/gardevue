import type { Item } from "@/lib/types"

import { ItemCard } from "./item-card"

interface ItemGridProps {
  items: Item[]
  onItemClick?: (item: Item) => void
}

export function ItemGrid({ items, onItemClick }: ItemGridProps) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => (
        <ItemCard
          key={item.id}
          item={item}
          onClick={() => onItemClick?.(item)}
        />
      ))}
    </div>
  )
}

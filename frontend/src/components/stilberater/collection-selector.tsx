import { useState } from "react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { cn } from "@/lib/utils"
import { FolderOpen, Check } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import { useCollections } from "@/hooks/use-collections"

interface CollectionSelectorProps {
  selectedIds: string[]
  onSelectionChange: (ids: string[]) => void
}

export function CollectionSelector({
  selectedIds,
  onSelectionChange,
}: CollectionSelectorProps) {
  const [open, setOpen] = useState(false)
  const { currentUser } = useAuth()
  const { data: collections } = useCollections(currentUser?.id ?? "")

  const toggleCollection = (id: string) => {
    if (selectedIds.includes(id)) {
      onSelectionChange(selectedIds.filter((s) => s !== id))
    } else {
      onSelectionChange([...selectedIds, id])
    }
  }

  const selectedNames = (collections ?? [])
    .filter((c) => selectedIds.includes(c.id))
    .map((c) => c.name)

  return (
    <div className="flex items-center gap-2">
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger className="inline-flex cursor-pointer shrink-0 items-center justify-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm font-medium shadow-xs transition-colors hover:bg-accent hover:text-accent-foreground">
          <FolderOpen className="size-4" />
          Collections
        </PopoverTrigger>
        <PopoverContent className="w-64 p-2" align="start">
          {!collections || collections.length === 0 ? (
            <p className="p-2 text-center text-sm text-muted-foreground">
              Keine Collections vorhanden
            </p>
          ) : (
            <div className="flex flex-col gap-1">
              {collections.map((collection) => (
                <button
                  key={collection.id}
                  onClick={() => toggleCollection(collection.id)}
                  className={cn(
                    "flex items-center gap-2 rounded-md px-3 py-2 text-sm transition-colors hover:bg-muted",
                    selectedIds.includes(collection.id) && "bg-muted"
                  )}
                >
                  <div
                    className={cn(
                      "flex size-4 items-center justify-center rounded-sm border",
                      selectedIds.includes(collection.id)
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-muted-foreground/30"
                    )}
                  >
                    {selectedIds.includes(collection.id) && (
                      <Check className="size-3" />
                    )}
                  </div>
                  {collection.name}
                </button>
              ))}
              <Button
                size="sm"
                variant="ghost"
                className="mt-1 w-full"
                onClick={() => setOpen(false)}
              >
                Fertig
              </Button>
            </div>
          )}
        </PopoverContent>
      </Popover>
      {selectedNames.map((name) => (
        <Badge key={name} variant="secondary">
          {name}
        </Badge>
      ))}
      {selectedIds.length === 0 && (
        <span className="text-sm text-muted-foreground">
          Wähle Collections aus
        </span>
      )}
    </div>
  )
}

import type { Model } from "@/lib/types"

import { ModelCard } from "./model-card"

interface ModelGridProps {
  models: Model[]
  onModelClick?: (model: Model) => void
}

export function ModelGrid({ models, onModelClick }: ModelGridProps) {
  return (
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
      {models.map((model, index) => (
        <div
          key={model.id}
          className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both duration-300"
          style={{ animationDelay: `${Math.min(index * 50, 500)}ms` }}
        >
          <ModelCard
            model={model}
            onClick={() => onModelClick?.(model)}
          />
        </div>
      ))}
    </div>
  )
}

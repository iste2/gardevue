import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { getModelImageUrl } from "@/lib/api/models"
import type { Model } from "@/lib/types"

interface ModelCardProps {
  model: Model
  onClick?: () => void
}

const genderLabels: Record<string, string> = {
  male: "Männlich",
  female: "Weiblich",
  diverse: "Divers",
}

const bodyTypeLabels: Record<string, string> = {
  ectomorph: "Ectomorph",
  mesomorph: "Mesomorph",
  endomorph: "Endomorph",
}

export function ModelCard({ model, onClick }: ModelCardProps) {
  return (
    <Card
      className="group cursor-pointer overflow-hidden p-0 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
      onClick={onClick}
    >
      <div className="relative overflow-hidden">
        <AspectRatio ratio={3 / 4}>
          <img
            src={getModelImageUrl(model, "300x400")}
            alt={model.name || "Model"}
            className="absolute inset-0 h-full w-full rounded-t-xl object-cover transition-transform duration-300 group-hover:scale-[1.02]"
          />
        </AspectRatio>
        {model.public && (
          <Badge className="absolute top-2 right-2">Öffentlich</Badge>
        )}
      </div>
      <div className="flex flex-col gap-1 px-3 py-2">
        <p className="line-clamp-1 text-sm font-medium">
          {model.name || "Unbenannt"}
        </p>
        <div className="flex flex-wrap gap-1">
          <Badge variant="secondary" className="text-xs">
            {genderLabels[model.gender] ?? model.gender}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {bodyTypeLabels[model.body_type] ?? model.body_type}
          </Badge>
          <Badge variant="secondary" className="text-xs">
            {model.height} cm
          </Badge>
        </div>
      </div>
    </Card>
  )
}

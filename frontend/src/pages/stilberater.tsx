import { useCallback, useState } from "react"

import {
  PromptInput,
  type PromptInputMessage,
  PromptInputTextarea,
  PromptInputSubmit,
  PromptInputBody,
  PromptInputSelect,
  PromptInputSelectTrigger,
  PromptInputSelectContent,
  PromptInputSelectItem,
  PromptInputSelectValue,
} from "@/components/ai-elements/prompt-input"
import { Spinner } from "@/components/ui/spinner"

import { CollectionSelector } from "@/components/stilberater/collection-selector"
import { CollectionPreview } from "@/components/stilberater/collection-preview"
import { GenerationList } from "@/components/stilberater/generation-list"

import { mastraClient } from "@/lib/mastra"
import pb from "@/lib/pocketbase"
import { buildCollectionContext } from "@/lib/api/collection-context"
import { createOutfit, createGeneration } from "@/lib/api/outfits"
import { useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/hooks/use-auth"
import { toast } from "sonner"
import type { OutfitGeneration } from "@/lib/types"

const AGENT_ID = "stilberater-agent"

interface ToolResultData {
  imageBase64?: string
  imageMimeType?: string
  dressingInstruction?: string
  pose?: string
  itemIds?: string[]
  modelId?: string
}

export default function StilberaterPage() {
  const queryClient = useQueryClient()
  const { currentUser } = useAuth()
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>(
    []
  )
  const [outfitCount, setOutfitCount] = useState("3")
  const [isGenerating, setIsGenerating] = useState(false)
  const [activeGeneration, setActiveGeneration] =
    useState<OutfitGeneration | null>(null)
  const [completedOutfits, setCompletedOutfits] = useState(0)
  const [statusText, setStatusText] = useState("")

  const pendingCount = activeGeneration
    ? Math.max(0, activeGeneration.outfit_count - completedOutfits)
    : 0

  const handleSubmit = useCallback(
    async (message: PromptInputMessage) => {
      if (!message.text.trim() || !currentUser) return
      if (selectedCollectionIds.length === 0) {
        toast.error("Bitte wähle mindestens eine Collection aus.")
        return
      }

      setIsGenerating(true)
      setCompletedOutfits(0)
      setStatusText("Lade Garderobe...")

      try {
        // Build collection context
        const { contextMessage } = await buildCollectionContext(
          selectedCollectionIds
        )
        const count = parseInt(outfitCount, 10)

        // Create generation record in PocketBase
        setStatusText("Erstelle Anfrage...")
        const generation = await createGeneration({
          prompt: message.text,
          collection_refs: selectedCollectionIds,
          outfit_count: count,
          owner: currentUser.id,
        })

        // Set as active generation immediately so it appears in the list
        setActiveGeneration(generation)

        // Build the full prompt with context
        const fullText = `[KONTEXT]\n${contextMessage}[/KONTEXT]\n\nGeneriere genau ${count} Outfits.\n\n${message.text}`

        setStatusText("Generiere Outfits...")

        // Stream from agent (one-shot, no memory/thread)
        const agent = mastraClient.getAgent(AGENT_ID)
        const response = await agent.stream(
          [{ role: "user" as const, content: fullText }],
          {
            requestContext: { "pb-token": pb.authStore.token },
            maxSteps: 50,
          }
        )

        let currentToolArgs: Record<string, unknown> = {}
        let outfitsDone = 0

        await response.processDataStream({
          onChunk: async (chunk) => {
            if (chunk.type === "tool-call") {
              currentToolArgs = chunk.payload.args as Record<string, unknown>
              setStatusText(
                `Generiere Outfit ${outfitsDone + 1} von ${count}...`
              )
            } else if (chunk.type === "tool-result") {
              const result = chunk.payload.result as ToolResultData
              if (result?.imageBase64) {
                // Convert base64 to File and save to PocketBase
                try {
                  const byteString = atob(result.imageBase64)
                  const ab = new ArrayBuffer(byteString.length)
                  const ia = new Uint8Array(ab)
                  for (let i = 0; i < byteString.length; i++) {
                    ia[i] = byteString.charCodeAt(i)
                  }
                  const mimeType = result.imageMimeType || "image/jpeg"
                  const ext = mimeType.includes("png") ? "png" : "jpg"
                  const file = new File([ab], `outfit.${ext}`, {
                    type: mimeType,
                  })

                  const formData = new FormData()
                  formData.append("image", file)
                  formData.append("owner", currentUser.id)
                  formData.append("generation", generation.id)
                  formData.append("saved", "false")
                  formData.append("public", "false")

                  // Use tool result fields (echoed back from tool)
                  const modelId = result.modelId
                  if (modelId) formData.append("model", modelId)

                  const itemIds = result.itemIds
                  if (itemIds) {
                    for (const id of itemIds) {
                      formData.append("items", id)
                    }
                  }

                  const dressing =
                    result.dressingInstruction ||
                    (currentToolArgs.dressingInstruction as string)
                  if (dressing) {
                    formData.append("dressing_instruction", dressing)
                  }

                  const pose =
                    result.pose || (currentToolArgs.pose as string)
                  if (pose) formData.append("pose", pose)

                  await createOutfit(formData)
                  outfitsDone++
                  setCompletedOutfits(outfitsDone)

                  // Invalidate to show the new outfit card
                  queryClient.invalidateQueries({
                    queryKey: ["generation-outfits", generation.id],
                  })
                } catch (err) {
                  console.error("Failed to save outfit:", err)
                }
              }
              currentToolArgs = {}
            }
          },
        })

        setStatusText("")

        // Invalidate generation list to reflect final state
        queryClient.invalidateQueries({ queryKey: ["generations"] })
      } catch (error) {
        console.error("Generation error:", error)
        toast.error("Fehler bei der Outfit-Generierung. Bitte erneut versuchen.")
      } finally {
        setIsGenerating(false)
        setActiveGeneration(null)
        setCompletedOutfits(0)
        setStatusText("")
      }
    },
    [currentUser, selectedCollectionIds, outfitCount, queryClient]
  )

  return (
    <div className="flex flex-1 flex-col gap-6">
      <h1 className="text-2xl font-bold tracking-tight">Stilberater</h1>

      {/* Prompt Input */}
      <PromptInput onSubmit={handleSubmit}>
        <PromptInputBody>
          <div className="flex items-center gap-1">
            <CollectionSelector
              selectedIds={selectedCollectionIds}
              onSelectionChange={setSelectedCollectionIds}
            />
            <PromptInputSelect
              value={outfitCount}
              onValueChange={setOutfitCount}
            >
              <PromptInputSelectTrigger className="w-auto min-w-[100px]">
                <PromptInputSelectValue />
              </PromptInputSelectTrigger>
              <PromptInputSelectContent>
                <PromptInputSelectItem value="1">
                  1 Outfit
                </PromptInputSelectItem>
                <PromptInputSelectItem value="2">
                  2 Outfits
                </PromptInputSelectItem>
                <PromptInputSelectItem value="3">
                  3 Outfits
                </PromptInputSelectItem>
                <PromptInputSelectItem value="4">
                  4 Outfits
                </PromptInputSelectItem>
                <PromptInputSelectItem value="5">
                  5 Outfits
                </PromptInputSelectItem>
              </PromptInputSelectContent>
            </PromptInputSelect>
          </div>
          <PromptInputTextarea
            placeholder={
              selectedCollectionIds.length === 0
                ? "Wähle zuerst Collections aus..."
                : "Beschreibe das gewünschte Outfit..."
            }
            disabled={isGenerating}
          />
          <PromptInputSubmit
            disabled={isGenerating || selectedCollectionIds.length === 0}
          />
        </PromptInputBody>
      </PromptInput>

      {/* Collection Preview */}
      <CollectionPreview collectionIds={selectedCollectionIds} />

      {/* Generation Status */}
      {isGenerating && statusText && (
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner className="size-4" />
          {statusText}
        </div>
      )}

      {/* Generation Results */}
      {currentUser && (
        <GenerationList
          userId={currentUser.id}
          activeGeneration={activeGeneration}
          pendingCount={pendingCount}
        />
      )}
    </div>
  )
}

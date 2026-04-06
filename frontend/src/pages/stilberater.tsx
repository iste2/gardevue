import { useCallback, useState } from "react"
import type { UIMessage } from "ai"
import { nanoid } from "nanoid"
import { Sparkles } from "lucide-react"

import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation"
import {
  Message,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message"
import {
  PromptInput,
  type PromptInputMessage,
} from "@/components/ai-elements/prompt-input"
import { PromptInputTextarea } from "@/components/ai-elements/prompt-input"
import { PromptInputSubmit } from "@/components/ai-elements/prompt-input"
import { PromptInputBody } from "@/components/ai-elements/prompt-input"
import { Spinner } from "@/components/ui/spinner"

import { ThreadSidebar } from "@/components/stilberater/thread-sidebar"
import { CollectionSelector } from "@/components/stilberater/collection-selector"
import { CollectionPreview } from "@/components/stilberater/collection-preview"
import { OutfitMessage } from "@/components/stilberater/outfit-message"

import { mastraClient } from "@/lib/mastra"
import pb from "@/lib/pocketbase"
import { buildCollectionContext } from "@/lib/api/collection-context"
import { useQueryClient } from "@tanstack/react-query"
import { useAuth } from "@/hooks/use-auth"
import { useCreateThread, useThread, useUpdateThread } from "@/hooks/use-threads"

type StreamingPhase = "idle" | "thinking" | "tool-calling" | "streaming"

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
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null)
  const [selectedCollectionIds, setSelectedCollectionIds] = useState<string[]>(
    []
  )
  const [messages, setMessages] = useState<UIMessage[]>([])
  const [isStreaming, setIsStreaming] = useState(false)
  const [isBuildingContext, setIsBuildingContext] = useState(false)
  const [streamingPhase, setStreamingPhase] = useState<StreamingPhase>("idle")
  const [toolResults, setToolResults] = useState<
    Record<string, ToolResultData>
  >({})
  const [contextSent, setContextSent] = useState(false)
  const createThread = useCreateThread()
  const { data: activeThread } = useThread(activeThreadId)
  const updateThread = useUpdateThread()

  const handleSelectThread = useCallback(
    async (threadId: string) => {
      const newId = threadId || null
      setActiveThreadId(newId)
      setMessages([])
      setToolResults({})
      setContextSent(false)

      if (!newId) {
        setSelectedCollectionIds([])
        return
      }

      // Fetch thread details and messages in parallel
      try {
        const threadRef = mastraClient.getMemoryThread({
          threadId: newId,
          agentId: AGENT_ID,
        })
        const [threadDetails, result] = await Promise.all([
          threadRef.get(),
          threadRef.listMessages({ perPage: 100 }),
        ])

        // Restore collection selection from thread metadata
        const storedCollections = threadDetails?.metadata?.collectionIds
        if (Array.isArray(storedCollections)) {
          setSelectedCollectionIds(storedCollections as string[])
        } else {
          setSelectedCollectionIds([])
        }

        const msgs = (result.messages ?? result) as {
          id: string
          role: string
          content:
            | string
            | {
                format?: number
                parts?: { type: string; text: string }[]
              }
        }[]
        if (!Array.isArray(msgs)) return

        const extractText = (
          content:
            | string
            | {
                format?: number
                parts?: { type: string; text: string }[]
              }
        ): string => {
          if (typeof content === "string") return content
          if (content?.parts) {
            return content.parts
              .filter((p) => p.type === "text")
              .map((p) => p.text)
              .join("")
          }
          return String(content || "")
        }

        const uiMessages: UIMessage[] = msgs
          .filter((msg) => msg.role === "user" || msg.role === "assistant")
          .map((msg) => {
            let text = extractText(msg.content)
            // Strip [KONTEXT]...[/KONTEXT] from displayed user messages
            if (msg.role === "user") {
              text = text.replace(/\[KONTEXT\][\s\S]*?\[\/KONTEXT\]\s*/g, "")
            }
            return {
              id: msg.id || nanoid(),
              role: msg.role as "user" | "assistant",
              parts: [{ type: "text" as const, text }],
            }
          })

        setMessages(uiMessages)
        if (uiMessages.length > 0) {
          setContextSent(true)
        }
      } catch (error) {
        console.error("Failed to load thread:", error)
      }
    },
    []
  )

  const handleCollectionChange = useCallback(
    (ids: string[]) => {
      setSelectedCollectionIds(ids)
      if (activeThreadId && currentUser) {
        updateThread.mutate({
          threadId: activeThreadId,
          title: activeThread?.title || "Neuer Chat",
          metadata: {
            agent: AGENT_ID,
            ...(activeThread?.metadata || {}),
            collectionIds: ids,
          },
          resourceId: currentUser.id,
        })
      }
    },
    [activeThreadId, currentUser, activeThread, updateThread]
  )

  const handleSubmit = useCallback(
    async (message: PromptInputMessage) => {
      if (!message.text.trim() || !currentUser) return

      let threadId = activeThreadId

      // Auto-create thread if none exists
      if (!threadId) {
        const result = await createThread.mutateAsync({
          userId: currentUser.id,
          title: message.text.slice(0, 50),
          metadata: { collectionIds: selectedCollectionIds },
        })
        const thread = (result as { thread?: { id: string } }).thread ?? result
        threadId = (thread as { id: string }).id
        setActiveThreadId(threadId)
      }

      // Add user message to UI immediately (before context build)
      const userMessage: UIMessage = {
        id: nanoid(),
        role: "user",
        parts: [{ type: "text", text: message.text }],
      }
      setMessages((prev) => [...prev, userMessage])

      // Build context for first message
      let fullText = message.text
      if (!contextSent && selectedCollectionIds.length > 0) {
        setIsBuildingContext(true)
        try {
          const { contextMessage } = await buildCollectionContext(
            selectedCollectionIds
          )
          fullText = `[KONTEXT]\n${contextMessage}[/KONTEXT]\n\n${message.text}`
          setContextSent(true)
        } finally {
          setIsBuildingContext(false)
        }
      }

      // Add assistant placeholder
      const assistantId = nanoid()
      const assistantMessage: UIMessage = {
        id: assistantId,
        role: "assistant",
        parts: [],
      }
      setMessages((prev) => [...prev, assistantMessage])
      setIsStreaming(true)
      setStreamingPhase("thinking")

      let currentText = ""

      try {
        const agent = mastraClient.getAgent(AGENT_ID)
        const response = await agent.stream(
          [{ role: "user" as const, content: fullText }],
          {
            memory: {
              thread: threadId!,
              resource: currentUser.id,
            },
            requestContext: { "pb-token": pb.authStore.token },
          }
        )

        let currentToolCallId: string | null = null
        let currentToolArgs: Record<string, unknown> = {}
        let hasStartedStreaming = false

        await response.processDataStream({
          onChunk: async (chunk) => {
            if (chunk.type === "text-delta") {
              if (!hasStartedStreaming) {
                hasStartedStreaming = true
                setStreamingPhase("streaming")
              }
              currentText += chunk.payload.text
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantId
                    ? {
                        ...m,
                        parts: [{ type: "text", text: currentText }],
                      }
                    : m
                )
              )
            } else if (chunk.type === "tool-call") {
              currentToolCallId = chunk.payload.toolCallId
              currentToolArgs = chunk.payload.args as Record<string, unknown>
              setStreamingPhase("tool-calling")
            } else if (chunk.type === "tool-result") {
              const result = chunk.payload.result as ToolResultData
              if (result?.imageBase64 && currentToolCallId) {
                const toolData: ToolResultData = {
                  imageBase64: result.imageBase64,
                  imageMimeType: result.imageMimeType,
                  dressingInstruction:
                    (currentToolArgs.dressingInstruction as string) || undefined,
                  pose: (currentToolArgs.pose as string) || undefined,
                  itemIds: (currentToolArgs.itemIds as string[]) || undefined,
                  modelId: (currentToolArgs.modelId as string) || undefined,
                }
                setToolResults((prev) => ({
                  ...prev,
                  [assistantId]: toolData,
                }))
              }
              currentToolCallId = null
              currentToolArgs = {}
              setStreamingPhase("streaming")
            }
          },
        })
      } catch (error) {
        console.error("Stream error:", error)
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  parts: [
                    {
                      type: "text",
                      text:
                        currentText ||
                        "Es ist ein Fehler aufgetreten. Bitte versuche es erneut.",
                    },
                  ],
                }
              : m
          )
        )
      } finally {
        setIsStreaming(false)
        setStreamingPhase("idle")
        // Refresh thread list after delay to pick up server-generated title
        setTimeout(() => {
          queryClient.invalidateQueries({ queryKey: ["threads"] })
        }, 1500)
      }
    },
    [activeThreadId, currentUser, selectedCollectionIds, createThread, contextSent]
  )

  return (
    <div className="flex h-[calc(100vh-4rem)] overflow-hidden">
      <ThreadSidebar
        activeThreadId={activeThreadId}
        onSelectThread={handleSelectThread}
      />

      <div className="flex flex-1 flex-col">
        {/* Collection Selector */}
        <div className="border-b px-4 py-3">
          <CollectionSelector
            selectedIds={selectedCollectionIds}
            onSelectionChange={handleCollectionChange}
          />
        </div>
        <CollectionPreview collectionIds={selectedCollectionIds} />

        {/* Chat Area */}
        <Conversation className="flex-1">
          <ConversationContent className="gap-6">
            {messages.length === 0 ? (
              <ConversationEmptyState
                title="Stilberater"
                description="Wähle eine oder mehrere Collections aus und frage mich nach Outfit-Vorschlägen!"
                icon={<Sparkles className="size-8" />}
              />
            ) : (
              messages.map((message) => (
                <Message key={message.id} from={message.role}>
                  <MessageContent>
                    {message.role === "user" ? (
                      <p>
                        {message.parts
                          .filter((p) => p.type === "text")
                          .map((p) => (p as { text: string }).text)
                          .join("")}
                      </p>
                    ) : (
                      <>
                        <MessageResponse>
                          {message.parts
                            .filter((p) => p.type === "text")
                            .map((p) => (p as { text: string }).text)
                            .join("")}
                        </MessageResponse>
                        {toolResults[message.id] && (
                          <OutfitMessage
                            imageBase64={toolResults[message.id].imageBase64!}
                            imageMimeType={
                              toolResults[message.id].imageMimeType!
                            }
                            dressingInstruction={
                              toolResults[message.id].dressingInstruction
                            }
                            pose={toolResults[message.id].pose}
                            itemIds={toolResults[message.id].itemIds}
                            modelId={toolResults[message.id].modelId}
                          />
                        )}
                      </>
                    )}
                  </MessageContent>
                </Message>
              ))
            )}
            {isBuildingContext && (
              <div className="flex items-center gap-2 px-1 text-sm text-muted-foreground">
                <Spinner className="size-3" />
                Lade Garderobe...
              </div>
            )}
            {isStreaming && messages.length > 0 && (
              <div className="flex items-center gap-2 px-1 text-sm text-muted-foreground">
                <Spinner className="size-3" />
                {streamingPhase === "tool-calling"
                  ? "Generiere Outfit-Bild... (ca. 30-60 Sek.)"
                  : streamingPhase === "streaming"
                    ? "Schreibt..."
                    : "Denkt nach..."}
              </div>
            )}
          </ConversationContent>
          <ConversationScrollButton />
        </Conversation>

        {/* Prompt Input */}
        <div className="border-t p-4">
          <PromptInput
            onSubmit={handleSubmit}
            className="mx-auto max-w-3xl"
          >
            <PromptInputBody>
              <PromptInputTextarea
                placeholder={
                  selectedCollectionIds.length === 0
                    ? "Wähle zuerst eine Collection aus..."
                    : "Frag mich nach einem Outfit..."
                }
                disabled={isStreaming}
              />
              <PromptInputSubmit
                disabled={isStreaming || selectedCollectionIds.length === 0}
              />
            </PromptInputBody>
          </PromptInput>
        </div>
      </div>
    </div>
  )
}

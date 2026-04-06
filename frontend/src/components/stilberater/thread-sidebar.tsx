import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { cn } from "@/lib/utils"
import { MessageSquarePlus, Trash2 } from "lucide-react"
import { useAuth } from "@/hooks/use-auth"
import { useThreads, useCreateThread, useDeleteThread } from "@/hooks/use-threads"

interface ThreadSidebarProps {
  activeThreadId: string | null
  onSelectThread: (threadId: string) => void
}

export function ThreadSidebar({
  activeThreadId,
  onSelectThread,
}: ThreadSidebarProps) {
  const { currentUser } = useAuth()
  const { data: threads, isLoading } = useThreads(currentUser?.id ?? "")
  const createThread = useCreateThread()
  const deleteThread = useDeleteThread()

  const handleNewChat = async () => {
    if (!currentUser) return
    const result = await createThread.mutateAsync({ userId: currentUser.id })
    const thread = (result as { thread?: { id: string } }).thread ?? result
    onSelectThread((thread as { id: string }).id)
  }

  const handleDelete = async (e: React.MouseEvent, threadId: string) => {
    e.stopPropagation()
    await deleteThread.mutateAsync(threadId)
    if (activeThreadId === threadId) {
      onSelectThread("")
    }
  }

  const threadList = Array.isArray(threads) ? threads : []

  return (
    <div className="flex h-full w-64 flex-col border-r bg-muted/30">
      <div className="flex items-center justify-between border-b p-3">
        <h2 className="text-sm font-semibold">Chats</h2>
        <Button
          size="icon-sm"
          variant="ghost"
          onClick={handleNewChat}
          disabled={createThread.isPending}
        >
          <MessageSquarePlus className="size-4" />
        </Button>
      </div>
      <ScrollArea className="flex-1">
        <div className="flex flex-col gap-1 p-2">
          {isLoading && (
            <p className="p-3 text-center text-xs text-muted-foreground">
              Laden...
            </p>
          )}
          {!isLoading && threadList.length === 0 && (
            <p className="p-3 text-center text-xs text-muted-foreground">
              Noch keine Chats. Starte einen neuen!
            </p>
          )}
          {threadList.map((thread: { id: string; title?: string; createdAt?: string }) => (
            <button
              key={thread.id}
              onClick={() => onSelectThread(thread.id)}
              className={cn(
                "group flex w-full items-center justify-between rounded-md px-3 py-2 text-left text-sm transition-colors",
                activeThreadId === thread.id
                  ? "bg-accent text-accent-foreground"
                  : "hover:bg-muted"
              )}
            >
              <span className="min-w-0 truncate">
                {thread.title || "Neuer Chat"}
              </span>
              <span
                role="button"
                tabIndex={-1}
                className="inline-flex size-6 shrink-0 items-center justify-center rounded-md opacity-0 transition-opacity hover:bg-muted group-hover:opacity-100"
                onClick={(e) => handleDelete(e, thread.id)}
              >
                <Trash2 className="size-3" />
              </span>
            </button>
          ))}
        </div>
      </ScrollArea>
    </div>
  )
}

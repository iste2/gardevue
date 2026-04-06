import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import { mastraClient } from "@/lib/mastra"

const AGENT_ID = "stilberater-agent"

export function useThreads(userId: string) {
  return useQuery({
    queryKey: ["threads", userId],
    queryFn: async () => {
      const result = await mastraClient.listMemoryThreads({
        resourceId: userId,
        agentId: AGENT_ID,
      })
      return result.threads ?? result
    },
    enabled: !!userId,
  })
}

export function useCreateThread() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      userId,
      title,
      metadata,
    }: {
      userId: string
      title?: string
      metadata?: Record<string, unknown>
    }) => {
      return mastraClient.createMemoryThread({
        title: title || "Neuer Chat",
        resourceId: userId,
        metadata: { agent: AGENT_ID, ...metadata },
        agentId: AGENT_ID,
      })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["threads"] })
    },
  })
}

export function useThreadMessages(threadId: string | null) {
  return useQuery({
    queryKey: ["thread-messages", threadId],
    queryFn: async () => {
      if (!threadId) return []
      const thread = mastraClient.getMemoryThread({
        threadId,
        agentId: AGENT_ID,
      })
      const result = await thread.listMessages({ perPage: 100 })
      return result.messages ?? result
    },
    enabled: !!threadId,
  })
}

export function useThread(threadId: string | null) {
  return useQuery({
    queryKey: ["thread", threadId],
    queryFn: async () => {
      if (!threadId) return null
      const thread = mastraClient.getMemoryThread({
        threadId,
        agentId: AGENT_ID,
      })
      return thread.get()
    },
    enabled: !!threadId,
  })
}

export function useUpdateThread() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({
      threadId,
      title,
      metadata,
      resourceId,
    }: {
      threadId: string
      title: string
      metadata: Record<string, unknown>
      resourceId: string
    }) => {
      const thread = mastraClient.getMemoryThread({
        threadId,
        agentId: AGENT_ID,
      })
      return thread.update({ title, metadata, resourceId })
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["threads"] })
      queryClient.invalidateQueries({ queryKey: ["thread"] })
    },
  })
}

export function useDeleteThread() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (threadId: string) => {
      const thread = mastraClient.getMemoryThread({
        threadId,
        agentId: AGENT_ID,
      })
      return thread.delete()
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["threads"] })
    },
  })
}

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
    }: {
      userId: string
      title?: string
    }) => {
      return mastraClient.createMemoryThread({
        title: title || "Neuer Chat",
        resourceId: userId,
        metadata: { agent: AGENT_ID },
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

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import { getOutfits, createOutfit, deleteOutfit } from "@/lib/api/outfits"

export function useOutfits(userId: string) {
  return useQuery({
    queryKey: ["outfits", "list", userId],
    queryFn: () => getOutfits(userId),
    enabled: !!userId,
  })
}

export function useCreateOutfit() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: FormData) => createOutfit(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outfits"] })
    },
  })
}

export function useDeleteOutfit() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteOutfit(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outfits"] })
    },
  })
}

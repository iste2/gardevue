import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import {
  getOutfits,
  getOutfit,
  createOutfit,
  deleteOutfit,
  getSavedOutfits,
  getPublicOutfits,
  toggleOutfitSaved,
  toggleOutfitPublic,
  getGenerations,
  createGeneration,
  getGenerationOutfits,
} from "@/lib/api/outfits"

// ── Outfits ────────────────────────────────────────────────────────────────

export function useOutfits(userId: string) {
  return useQuery({
    queryKey: ["outfits", "list", userId],
    queryFn: () => getOutfits(userId),
    enabled: !!userId,
  })
}

export function useOutfit(id: string) {
  return useQuery({
    queryKey: ["outfits", "detail", id],
    queryFn: () => getOutfit(id),
    enabled: !!id,
  })
}

export function useCreateOutfit() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: FormData) => createOutfit(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outfits"] })
      queryClient.invalidateQueries({ queryKey: ["generation-outfits"] })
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

export function useSavedOutfits(userId: string) {
  return useQuery({
    queryKey: ["outfits", "saved", userId],
    queryFn: () => getSavedOutfits(userId),
    enabled: !!userId,
  })
}

export function usePublicOutfits() {
  return useQuery({
    queryKey: ["outfits", "public"],
    queryFn: () => getPublicOutfits(),
  })
}

export function useToggleOutfitSaved() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, saved }: { id: string; saved: boolean }) =>
      toggleOutfitSaved(id, saved),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outfits"] })
      queryClient.invalidateQueries({ queryKey: ["generation-outfits"] })
    },
  })
}

export function useToggleOutfitPublic() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, isPublic }: { id: string; isPublic: boolean }) =>
      toggleOutfitPublic(id, isPublic),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["outfits"] })
    },
  })
}

// ── Generations ────────────────────────────────────────────────────────────

export function useGenerations(userId: string) {
  return useQuery({
    queryKey: ["generations", "list", userId],
    queryFn: () => getGenerations(userId),
    enabled: !!userId,
  })
}

export function useCreateGeneration() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: {
      prompt: string
      collection_refs: string[]
      outfit_count: number
      owner: string
    }) => createGeneration(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["generations"] })
    },
  })
}

export function useGenerationOutfits(generationId: string) {
  return useQuery({
    queryKey: ["generation-outfits", generationId],
    queryFn: () => getGenerationOutfits(generationId),
    enabled: !!generationId,
  })
}

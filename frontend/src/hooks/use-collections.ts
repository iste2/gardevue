import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import {
  getCollections,
  getCollection,
  createCollection,
  updateCollection,
  deleteCollection,
  getCollectionItems,
  addItemToCollection,
  removeItemFromCollection,
} from "@/lib/api/collections"

export function useCollections(userId: string) {
  return useQuery({
    queryKey: ["collections", "list", userId],
    queryFn: () => getCollections(userId),
    enabled: !!userId,
  })
}

export function useCollection(id: string) {
  return useQuery({
    queryKey: ["collections", "detail", id],
    queryFn: () => getCollection(id),
    enabled: !!id,
  })
}

export function useCreateCollection() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: { name: string; owner: string }) =>
      createCollection(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["collections"] })
    },
  })
}

export function useUpdateCollection() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: { name: string } }) =>
      updateCollection(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["collections"] })
    },
  })
}

export function useDeleteCollection() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteCollection(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["collections"] })
    },
  })
}

export function useCollectionItems(collectionId: string) {
  return useQuery({
    queryKey: ["collection-items", collectionId],
    queryFn: () => getCollectionItems(collectionId),
    enabled: !!collectionId,
  })
}

export function useAddToCollection() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      collectionId,
      itemId,
    }: {
      collectionId: string
      itemId: string
    }) => addItemToCollection(collectionId, itemId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["collection-items"] })
    },
  })
}

export function useRemoveFromCollection() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => removeItemFromCollection(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["collection-items"] })
    },
  })
}

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import {
  getItems,
  getItem,
  createItem,
  updateItem,
  deleteItem,
  getPublicItems,
} from "@/lib/api/items"

export function useItems(userId: string) {
  return useQuery({
    queryKey: ["items", "list", userId],
    queryFn: () => getItems(userId),
    enabled: !!userId,
  })
}

export function useItem(id: string) {
  return useQuery({
    queryKey: ["items", "detail", id],
    queryFn: () => getItem(id),
    enabled: !!id,
  })
}

export function useCreateItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: FormData) => createItem(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["items"] })
    },
  })
}

export function useUpdateItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: FormData }) =>
      updateItem(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["items"] })
    },
  })
}

export function useDeleteItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteItem(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["items"] })
    },
  })
}

export function usePublicItems() {
  return useQuery({
    queryKey: ["items", "public"],
    queryFn: getPublicItems,
  })
}

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query"

import {
  getModels,
  getModel,
  createModel,
  updateModel,
  deleteModel,
  getPublicModels,
} from "@/lib/api/models"

export function useModels(userId: string) {
  return useQuery({
    queryKey: ["models", "list", userId],
    queryFn: () => getModels(userId),
    enabled: !!userId,
  })
}

export function useModel(id: string) {
  return useQuery({
    queryKey: ["models", "detail", id],
    queryFn: () => getModel(id),
    enabled: !!id,
  })
}

export function useCreateModel() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (data: FormData) => createModel(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] })
    },
  })
}

export function useUpdateModel() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: FormData }) =>
      updateModel(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] })
    },
  })
}

export function useDeleteModel() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deleteModel(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["models"] })
    },
  })
}

export function usePublicModels() {
  return useQuery({
    queryKey: ["models", "public"],
    queryFn: getPublicModels,
  })
}

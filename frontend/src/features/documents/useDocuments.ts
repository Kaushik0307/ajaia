import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createDocument,
  deleteDocument,
  getDocument,
  listOwnedDocuments,
  listSharedDocuments,
  searchDocuments,
  updateDocument,
} from "@/api/documents";
import { getApiErrorMessage } from "@/api/client";
import type { CreateDocumentInput, UpdateDocumentInput } from "@/types";
import { documentKeys } from "./queryKeys";

export function useOwnedDocuments() {
  return useQuery({
    queryKey: documentKeys.owned,
    queryFn: listOwnedDocuments,
  });
}

export function useSharedDocuments() {
  return useQuery({
    queryKey: documentKeys.shared,
    queryFn: listSharedDocuments,
  });
}

export function useDocumentSearch(query: string) {
  return useQuery({
    queryKey: documentKeys.search(query),
    queryFn: () => searchDocuments(query),
    enabled: query.trim().length > 0,
  });
}

export function useDocument(id: number) {
  return useQuery({
    queryKey: documentKeys.detail(id),
    queryFn: () => getDocument(id),
    enabled: Number.isFinite(id) && id > 0,
  });
}

export function useCreateDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateDocumentInput) => createDocument(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: documentKeys.owned });
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
}

export function useUpdateDocument(id: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: UpdateDocumentInput) => updateDocument(id, input),
    onSuccess: (updated) => {
      queryClient.setQueryData(documentKeys.detail(id), updated);
      void queryClient.invalidateQueries({ queryKey: documentKeys.owned });
      void queryClient.invalidateQueries({ queryKey: documentKeys.shared });
    },
  });
}

export function useDeleteDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => deleteDocument(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: documentKeys.owned });
      toast.success("Document deleted");
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
}

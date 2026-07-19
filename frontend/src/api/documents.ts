import { api } from "./client";
import type {
  CreateDocumentInput,
  DocumentDetail,
  DocumentSummary,
  UpdateDocumentInput,
} from "@/types";

export async function listOwnedDocuments(): Promise<DocumentSummary[]> {
  const { data } = await api.get<DocumentSummary[]>("/documents");
  return data;
}

export async function listSharedDocuments(): Promise<DocumentSummary[]> {
  const { data } = await api.get<DocumentSummary[]>("/documents/shared");
  return data;
}

export async function searchDocuments(query: string): Promise<DocumentSummary[]> {
  const { data } = await api.get<DocumentSummary[]>("/documents/search", {
    params: { q: query },
  });
  return data;
}

export async function getDocument(id: number): Promise<DocumentDetail> {
  const { data } = await api.get<DocumentDetail>(`/documents/${id}`);
  return data;
}

export async function createDocument(
  input: CreateDocumentInput,
): Promise<DocumentDetail> {
  const { data } = await api.post<DocumentDetail>("/documents", input);
  return data;
}

export async function updateDocument(
  id: number,
  input: UpdateDocumentInput,
): Promise<DocumentDetail> {
  const { data } = await api.patch<DocumentDetail>(`/documents/${id}`, input);
  return data;
}

export async function deleteDocument(id: number): Promise<void> {
  await api.delete(`/documents/${id}`);
}

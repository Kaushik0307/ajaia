import { api } from "./client";
import type { Share } from "@/types";

export async function listShares(documentId: number): Promise<Share[]> {
  const { data } = await api.get<Share[]>(`/documents/${documentId}/shares`);
  return data;
}

export async function shareDocument(
  documentId: number,
  email: string,
): Promise<Share> {
  const { data } = await api.post<Share>(`/documents/${documentId}/shares`, {
    email,
  });
  return data;
}

export async function revokeShare(
  documentId: number,
  userId: number,
): Promise<void> {
  await api.delete(`/documents/${documentId}/shares/${userId}`);
}

import { api } from "./client";
import type { DocumentDetail } from "@/types";

/** Upload a .txt or .md file and receive the created document. */
export async function uploadDocument(file: File): Promise<DocumentDetail> {
  const formData = new FormData();
  formData.append("file", file);
  const { data } = await api.post<DocumentDetail>("/uploads", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return data;
}

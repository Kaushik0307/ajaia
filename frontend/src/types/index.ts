/** Shared TypeScript domain types mirroring the backend schemas. */

export interface User {
  id: number;
  email: string;
  full_name: string;
  created_at: string;
}

export interface DocumentSummary {
  id: number;
  title: string;
  owner_id: number;
  created_at: string;
  updated_at: string;
  owner: User;
}

export interface DocumentDetail extends DocumentSummary {
  content: string;
}

export interface Share {
  id: number;
  document_id: number;
  created_at: string;
  user: User;
}

export interface AuthToken {
  access_token: string;
  token_type: string;
}

export interface CreateDocumentInput {
  title: string;
  content?: string;
}

export interface UpdateDocumentInput {
  title?: string;
  content?: string;
}

/** Centralized TanStack Query keys for cache consistency. */
export const documentKeys = {
  all: ["documents"] as const,
  owned: ["documents", "owned"] as const,
  shared: ["documents", "shared"] as const,
  search: (query: string) => ["documents", "search", query] as const,
  detail: (id: number) => ["documents", "detail", id] as const,
  shares: (id: number) => ["documents", id, "shares"] as const,
};

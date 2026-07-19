import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { FileText, FolderOpen, Plus, Search, Users, X } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/layouts/AppHeader";
import { Button } from "@/components/ui/Button";
import { DocumentGridSkeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DocumentCard } from "@/components/DocumentCard";
import { ShareModal } from "@/components/ShareModal";
import { UploadButton } from "@/components/UploadButton";
import {
  useCreateDocument,
  useDeleteDocument,
  useDocumentSearch,
  useOwnedDocuments,
  useSharedDocuments,
} from "@/features/documents/useDocuments";
import { useDebounce } from "@/hooks/useDebounce";
import { useAuth } from "@/features/auth/AuthContext";
import type { DocumentSummary } from "@/types";

export function DashboardPage() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const owned = useOwnedDocuments();
  const shared = useSharedDocuments();
  const createMutation = useCreateDocument();
  const deleteMutation = useDeleteDocument();

  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm.trim(), 300);
  const search = useDocumentSearch(debouncedSearch);

  const [shareTarget, setShareTarget] = useState<DocumentSummary | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentSummary | null>(null);

  const isSearching = debouncedSearch.length > 0;

  const handleCreate = () => {
    createMutation.mutate(
      { title: "Untitled document", content: "<p></p>" },
      {
        onSuccess: (doc) => {
          toast.success("Document created");
          navigate(`/documents/${doc.id}`);
        },
      },
    );
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    deleteMutation.mutate(deleteTarget.id, {
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const searchResults = useMemo(() => search.data ?? [], [search.data]);

  return (
    <div className="min-h-screen">
      <AppHeader>
        <div className="relative hidden max-w-xs flex-1 sm:block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search documents…"
            className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-8 text-sm text-slate-900 placeholder:text-slate-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          {searchTerm && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setSearchTerm("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </AppHeader>

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Your workspace
            </h1>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
              Create, upload and collaborate on documents.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <UploadButton />
            <Button onClick={handleCreate} isLoading={createMutation.isPending}>
              <Plus className="h-4 w-4" /> New Document
            </Button>
          </div>
        </div>

        {/* Mobile search */}
        <div className="relative mt-6 sm:hidden">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            placeholder="Search documents…"
            className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm dark:border-slate-700 dark:bg-slate-900"
          />
        </div>

        {isSearching ? (
          <section className="mt-8">
            <h2 className="mb-4 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Search results for "{debouncedSearch}"
            </h2>
            {search.isLoading ? (
              <DocumentGridSkeleton count={3} />
            ) : searchResults.length > 0 ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {searchResults.map((doc) => {
                  const isOwned = doc.owner_id === user?.id;
                  return (
                    <DocumentCard
                      key={doc.id}
                      document={doc}
                      variant={isOwned ? "owned" : "shared"}
                      onShare={isOwned ? setShareTarget : undefined}
                      onDelete={isOwned ? setDeleteTarget : undefined}
                    />
                  );
                })}
              </div>
            ) : (
              <EmptyState
                icon={Search}
                title="No matches"
                description="No documents match your search. Try a different keyword."
              />
            )}
          </section>
        ) : (
          <>
            {/* My Documents */}
            <section className="mt-8">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <FolderOpen className="h-4 w-4" /> My Documents
              </h2>
              {owned.isLoading ? (
                <DocumentGridSkeleton />
              ) : owned.data && owned.data.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {owned.data.map((doc) => (
                    <DocumentCard
                      key={doc.id}
                      document={doc}
                      variant="owned"
                      onShare={setShareTarget}
                      onDelete={setDeleteTarget}
                    />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={FileText}
                  title="No documents yet"
                  description="Create your first document or upload a .txt / .md file to get started."
                  action={
                    <Button onClick={handleCreate}>
                      <Plus className="h-4 w-4" /> New Document
                    </Button>
                  }
                />
              )}
            </section>

            {/* Shared With Me */}
            <section className="mt-10">
              <h2 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                <Users className="h-4 w-4" /> Shared With Me
              </h2>
              {shared.isLoading ? (
                <DocumentGridSkeleton count={3} />
              ) : shared.data && shared.data.length > 0 ? (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {shared.data.map((doc) => (
                    <DocumentCard key={doc.id} document={doc} variant="shared" />
                  ))}
                </div>
              ) : (
                <EmptyState
                  icon={Users}
                  title="Nothing shared yet"
                  description="Documents other users share with you will appear here."
                />
              )}
            </section>
          </>
        )}
      </main>

      <ShareModal document={shareTarget} onClose={() => setShareTarget(null)} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete document"
        message={`Are you sure you want to delete "${deleteTarget?.title}"? This cannot be undone.`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

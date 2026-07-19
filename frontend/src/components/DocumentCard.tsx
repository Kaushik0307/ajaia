import { useNavigate } from "react-router-dom";
import { FileText, MoreVertical, Share2, Trash2, User as UserIcon } from "lucide-react";
import { useState } from "react";
import type { DocumentSummary } from "@/types";
import { formatRelativeTime } from "@/utils/format";
import { cn } from "@/utils/cn";

interface DocumentCardProps {
  document: DocumentSummary;
  variant: "owned" | "shared";
  onShare?: (document: DocumentSummary) => void;
  onDelete?: (document: DocumentSummary) => void;
}

/** A single document tile shown on the dashboard. */
export function DocumentCard({ document, variant, onShare, onDelete }: DocumentCardProps) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const open = () => navigate(`/documents/${document.id}`);

  return (
    <div
      className="group relative flex cursor-pointer flex-col rounded-xl border border-slate-200 bg-white p-5 transition-all hover:border-brand-300 hover:shadow-md dark:border-slate-800 dark:bg-slate-900 dark:hover:border-brand-700"
      onClick={open}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter") open();
      }}
    >
      <div className="flex items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand-50 text-brand-600 dark:bg-brand-900/40 dark:text-brand-300">
          <FileText className="h-5 w-5" />
        </div>

        {variant === "owned" && (
          <div className="relative" onClick={(event) => event.stopPropagation()}>
            <button
              type="button"
              aria-label="Document actions"
              onClick={() => setMenuOpen((value) => !value)}
              className="rounded-md p-1.5 text-slate-400 opacity-0 transition-opacity hover:bg-slate-100 group-hover:opacity-100 dark:hover:bg-slate-800"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            {menuOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setMenuOpen(false)}
                  aria-hidden
                />
                <div className="absolute right-0 z-20 mt-1 w-36 overflow-hidden rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-800">
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-200 dark:hover:bg-slate-700"
                    onClick={() => {
                      setMenuOpen(false);
                      onShare?.(document);
                    }}
                  >
                    <Share2 className="h-4 w-4" /> Share
                  </button>
                  <button
                    type="button"
                    className="flex w-full items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40"
                    onClick={() => {
                      setMenuOpen(false);
                      onDelete?.(document);
                    }}
                  >
                    <Trash2 className="h-4 w-4" /> Delete
                  </button>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      <h3 className="mt-4 line-clamp-2 text-base font-semibold text-slate-900 dark:text-slate-100">
        {document.title}
      </h3>

      <div className="mt-auto pt-4 text-xs text-slate-500 dark:text-slate-400">
        <p className={cn("flex items-center gap-1", variant === "owned" && "hidden")}>
          <UserIcon className="h-3.5 w-3.5" />
          {document.owner.full_name}
        </p>
        <p className="mt-1">Updated {formatRelativeTime(document.updated_at)}</p>
      </div>
    </div>
  );
}

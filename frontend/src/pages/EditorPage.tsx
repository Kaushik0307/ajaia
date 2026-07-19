import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Check, Cloud, Loader2, Share2 } from "lucide-react";
import { toast } from "sonner";
import { AppHeader } from "@/layouts/AppHeader";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { RichTextEditor, type ContentCounts } from "@/components/editor/RichTextEditor";
import { ShareModal } from "@/components/ShareModal";
import { useDocument, useUpdateDocument } from "@/features/documents/useDocuments";
import { useAuth } from "@/features/auth/AuthContext";
import { getApiErrorMessage } from "@/api/client";
import { TITLE_MAX_LENGTH } from "@/utils/validators";
import type { DocumentSummary } from "@/types";

type SaveState = "idle" | "dirty" | "saving" | "saved";

const AUTOSAVE_DELAY_MS = 2000;

export function EditorPage() {
  const { id } = useParams();
  const documentId = Number(id);
  const isValidId = Number.isFinite(documentId) && documentId > 0;
  const navigate = useNavigate();
  const { user } = useAuth();

  const { data: document, isLoading, isError, error } = useDocument(documentId);
  const updateMutation = useUpdateDocument(documentId);

  const [title, setTitle] = useState("");
  const [initialContent, setInitialContent] = useState("");
  const [ready, setReady] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [counts, setCounts] = useState<ContentCounts>({ characters: 0, words: 0 });
  const [shareOpen, setShareOpen] = useState(false);

  const saveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Always holds the freshest title/content so a save flush never uses stale data.
  const latest = useRef({ title: "", content: "" });
  const initialized = useRef(false);

  // Seed local state exactly once when the document first loads. The editor is
  // only mounted after this so its initial content is correct on creation.
  useEffect(() => {
    if (document && !initialized.current) {
      setTitle(document.title);
      setInitialContent(document.content);
      latest.current = { title: document.title, content: document.content };
      initialized.current = true;
      setReady(true);
    }
  }, [document]);

  const persist = useCallback(() => {
    const payload = latest.current;
    if (!payload.title.trim()) {
      toast.error("Title is required");
      setSaveState("dirty");
      return;
    }
    setSaveState("saving");
    updateMutation.mutate(
      { title: payload.title.trim(), content: payload.content },
      {
        onSuccess: () => setSaveState("saved"),
        onError: (err) => {
          setSaveState("dirty");
          toast.error(getApiErrorMessage(err, "Failed to save"));
        },
      },
    );
  }, [updateMutation]);

  const scheduleSave = useCallback(() => {
    setSaveState("dirty");
    if (saveTimer.current) clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(persist, AUTOSAVE_DELAY_MS);
  }, [persist]);

  const saveNow = useCallback(() => {
    if (saveTimer.current) clearTimeout(saveTimer.current);
    persist();
  }, [persist]);

  const handleTitleChange = (value: string) => {
    const trimmed = value.slice(0, TITLE_MAX_LENGTH);
    setTitle(trimmed);
    latest.current = { ...latest.current, title: trimmed };
    scheduleSave();
  };

  // Content lives in the ref only — never in state — so the editor is never
  // re-mounted mid-typing (which would reset the cursor).
  const handleContentChange = (html: string) => {
    latest.current = { ...latest.current, content: html };
    scheduleSave();
  };

  // Ctrl/Cmd+S keyboard shortcut to save immediately.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        saveNow();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [saveNow]);

  // Flush any pending save timer on unmount.
  useEffect(() => {
    return () => {
      if (saveTimer.current) clearTimeout(saveTimer.current);
    };
  }, []);

  if (isValidId && (isLoading || (!ready && !isError))) {
    return (
      <div className="min-h-screen">
        <AppHeader />
        <Spinner label="Loading document…" />
      </div>
    );
  }

  if (!isValidId || isError || !document) {
    return (
      <div className="min-h-screen">
        <AppHeader />
        <div className="mx-auto max-w-2xl px-4 py-20 text-center">
          <h1 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
            Unable to open document
          </h1>
          <p className="mt-2 text-sm text-slate-500 dark:text-slate-400">
            {getApiErrorMessage(error, "You may not have access to this document.")}
          </p>
          <Button className="mt-6" onClick={() => navigate("/")}>
            <ArrowLeft className="h-4 w-4" /> Back to dashboard
          </Button>
        </div>
      </div>
    );
  }

  const isOwner = user?.id === document.owner_id;

  return (
    <div className="min-h-screen">
      <AppHeader>
        <SaveIndicator state={saveState} />
        {isOwner && (
          <Button variant="secondary" size="sm" onClick={() => setShareOpen(true)}>
            <Share2 className="h-4 w-4" /> Share
          </Button>
        )}
      </AppHeader>

      <main className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <button
          type="button"
          onClick={() => navigate("/")}
          className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </button>

        {!isOwner && (
          <p className="mb-4 inline-block rounded-full bg-brand-50 px-3 py-1 text-xs font-medium text-brand-700 dark:bg-brand-900/40 dark:text-brand-300">
            Shared by {document.owner.full_name}
          </p>
        )}

        <input
          value={title}
          onChange={(event) => handleTitleChange(event.target.value)}
          placeholder="Untitled document"
          maxLength={TITLE_MAX_LENGTH}
          aria-label="Document title"
          className="mb-4 w-full bg-transparent text-3xl font-bold text-slate-900 outline-none placeholder:text-slate-300 dark:text-slate-100 dark:placeholder:text-slate-600"
        />

        <RichTextEditor
          key={document.id}
          content={initialContent}
          onChange={handleContentChange}
          onCharacterCountChange={setCounts}
        />

        <div className="mt-3 flex items-center justify-between text-xs text-slate-400 dark:text-slate-500">
          <span>
            {counts.words} {counts.words === 1 ? "word" : "words"} · {counts.characters}{" "}
            characters
          </span>
          <span>Press Ctrl+S to save · autosaves after 2s</span>
        </div>
      </main>

      {isOwner && (
        <ShareModal
          document={shareOpen ? (document as DocumentSummary) : null}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}

/** Visual indicator reflecting the current autosave state. */
function SaveIndicator({ state }: { state: SaveState }) {
  const config = {
    idle: { icon: Cloud, text: "Saved", className: "text-slate-400" },
    saved: { icon: Check, text: "Saved", className: "text-green-600 dark:text-green-400" },
    saving: { icon: Loader2, text: "Saving…", className: "text-slate-500" },
    dirty: {
      icon: Cloud,
      text: "Unsaved changes",
      className: "text-amber-600 dark:text-amber-400",
    },
  }[state];

  const Icon = config.icon;
  return (
    <span
      className={`hidden items-center gap-1.5 text-xs font-medium sm:flex ${config.className}`}
    >
      <Icon className={`h-3.5 w-3.5 ${state === "saving" ? "animate-spin" : ""}`} />
      {config.text}
    </span>
  );
}

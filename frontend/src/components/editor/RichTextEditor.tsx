import { useEffect } from "react";
import { EditorContent, useEditor, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Placeholder from "@tiptap/extension-placeholder";
import { EditorToolbar } from "./EditorToolbar";

export interface ContentCounts {
  characters: number;
  words: number;
}

interface RichTextEditorProps {
  content: string;
  onChange: (html: string) => void;
  onCharacterCountChange?: (counts: ContentCounts) => void;
}

/** Compute character and word counts from the editor's plain text. */
function computeCounts(editor: Editor): ContentCounts {
  const text = editor.getText();
  const words = text.trim().length === 0 ? 0 : text.trim().split(/\s+/).length;
  return { characters: text.length, words };
}

/**
 * TipTap-based rich text editor supporting bold, italic, underline, headings
 * and lists. Emits HTML on change so content persists with formatting intact,
 * plus live character/word counts (bonus feature).
 */
export function RichTextEditor({
  content,
  onChange,
  onCharacterCountChange,
}: RichTextEditorProps) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Underline,
      Placeholder.configure({ placeholder: "Start writing your document…" }),
    ],
    content,
    editorProps: {
      attributes: {
        class: "prose-editor-content px-6 py-6",
      },
    },
    onCreate: ({ editor: instance }) => {
      onCharacterCountChange?.(computeCounts(instance));
    },
    onUpdate: ({ editor: instance }) => {
      onChange(instance.getHTML());
      onCharacterCountChange?.(computeCounts(instance));
    },
  });

  // Keep the editor in sync when a different document is loaded.
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content, false);
      onCharacterCountChange?.(computeCounts(editor));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor, content]);

  return (
    <div className="prose-editor overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
      <EditorToolbar editor={editor} />
      <EditorContent editor={editor} />
    </div>
  );
}

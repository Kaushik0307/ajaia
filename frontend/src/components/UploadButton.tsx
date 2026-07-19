import { useRef } from "react";
import { useNavigate } from "react-router-dom";
import { Upload } from "lucide-react";
import { toast } from "sonner";
import { Button } from "./ui/Button";
import { useUploadDocument } from "@/features/documents/useUpload";

const ACCEPTED = ".txt,.md,.markdown";

/** Button that opens a file picker and uploads a .txt/.md file as a document. */
export function UploadButton() {
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const uploadMutation = useUploadDocument();

  const handleFile = (file: File | undefined) => {
    if (!file) return;
    uploadMutation.mutate(file, {
      onSuccess: (document) => {
        toast.success(`Imported "${document.title}"`);
        navigate(`/documents/${document.id}`);
      },
    });
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        className="hidden"
        onChange={(event) => {
          handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
      <Button
        variant="secondary"
        onClick={() => inputRef.current?.click()}
        isLoading={uploadMutation.isPending}
      >
        <Upload className="h-4 w-4" /> Upload
      </Button>
    </>
  );
}

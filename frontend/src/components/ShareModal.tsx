import { useForm } from "react-hook-form";
import { Trash2, UserPlus } from "lucide-react";
import { Modal } from "./ui/Modal";
import { Button } from "./ui/Button";
import { Input } from "./ui/Input";
import { Spinner } from "./ui/Spinner";
import { useRevokeShare, useShareDocument, useShares } from "@/features/documents/useShares";
import { shareSchema, type ShareFormValues } from "@/utils/validators";
import type { DocumentSummary } from "@/types";

interface ShareModalProps {
  document: DocumentSummary | null;
  onClose: () => void;
}

/** Modal for sharing a document by email and managing existing access. */
export function ShareModal({ document, onClose }: ShareModalProps) {
  const documentId = document?.id ?? 0;
  const open = Boolean(document);

  const { data: shares, isLoading } = useShares(documentId, open);
  const shareMutation = useShareDocument(documentId);
  const revokeMutation = useRevokeShare(documentId);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ShareFormValues>({ defaultValues: { email: "" } });

  const onSubmit = handleSubmit((values) => {
    const result = shareSchema.safeParse(values);
    if (!result.success) return;
    shareMutation.mutate(result.data.email, {
      onSuccess: () => reset({ email: "" }),
    });
  });

  return (
    <Modal open={open} onClose={onClose} title={`Share "${document?.title ?? ""}"`}>
      <form onSubmit={onSubmit} className="flex items-end gap-2">
        <div className="flex-1">
          <Input
            label="Invite by email"
            placeholder="teammate@example.com"
            error={errors.email?.message}
            {...register("email")}
          />
        </div>
        <Button type="submit" isLoading={shareMutation.isPending}>
          <UserPlus className="h-4 w-4" /> Share
        </Button>
      </form>

      <div>
        <p className="mb-2 text-sm font-medium text-slate-700 dark:text-slate-300">
          People with access
        </p>
        {isLoading ? (
          <Spinner label="Loading…" className="py-6" />
        ) : shares && shares.length > 0 ? (
          <ul className="divide-y divide-slate-100 dark:divide-slate-800">
            {shares.map((share) => (
              <li key={share.id} className="flex items-center justify-between py-2.5">
                <div>
                  <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
                    {share.user.full_name}
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {share.user.email}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Revoke access for ${share.user.email}`}
                  onClick={() => revokeMutation.mutate(share.user.id)}
                  isLoading={
                    revokeMutation.isPending &&
                    revokeMutation.variables === share.user.id
                  }
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg bg-slate-50 py-6 text-center text-sm text-slate-500 dark:bg-slate-800/50 dark:text-slate-400">
            Not shared with anyone yet.
          </p>
        )}
      </div>
    </Modal>
  );
}

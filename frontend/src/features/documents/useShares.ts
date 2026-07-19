import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { listShares, revokeShare, shareDocument } from "@/api/shares";
import { getApiErrorMessage } from "@/api/client";
import { documentKeys } from "./queryKeys";

export function useShares(documentId: number, enabled = true) {
  return useQuery({
    queryKey: documentKeys.shares(documentId),
    queryFn: () => listShares(documentId),
    enabled: enabled && documentId > 0,
  });
}

export function useShareDocument(documentId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => shareDocument(documentId, email),
    onSuccess: (share) => {
      void queryClient.invalidateQueries({
        queryKey: documentKeys.shares(documentId),
      });
      toast.success(`Shared with ${share.user.email}`);
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
}

export function useRevokeShare(documentId: number) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (userId: number) => revokeShare(documentId, userId),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        queryKey: documentKeys.shares(documentId),
      });
      toast.success("Access revoked");
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
}

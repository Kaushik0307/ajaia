import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { uploadDocument } from "@/api/uploads";
import { getApiErrorMessage } from "@/api/client";
import { documentKeys } from "./queryKeys";

export function useUploadDocument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => uploadDocument(file),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: documentKeys.owned });
    },
    onError: (error) => toast.error(getApiErrorMessage(error)),
  });
}

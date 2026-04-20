// features/users/queries.ts
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { listUsersApi, updateUserApi, UserUpdatePayload } from "@/features/users/api";

export function useUsersQuery() {
  return useQuery({
    queryKey: ["users"],
    queryFn: listUsersApi,
  });
}

export function useUpdateUserMutation() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, data }: { userId: number; data: UserUpdatePayload }) =>
      updateUserApi(userId, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["users"] });
    },
  });
}

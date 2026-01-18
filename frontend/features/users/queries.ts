// features/users/queries.ts
import { useQuery } from "@tanstack/react-query";
import { listUsersApi } from "@/features/users/api";

export function useUsersQuery() {
  return useQuery({
    queryKey: ["users"],
    queryFn: listUsersApi,
  });
}

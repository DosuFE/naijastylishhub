import { apiRequest } from "@/lib/api-client";
import type { AdminUserListQuery, AdminUserListResult } from "@/types/admin-user";

export const adminUserService = {
  listUsers(query: AdminUserListQuery = {}): Promise<AdminUserListResult> {
    return apiRequest<AdminUserListResult>({
      method: "GET",
      url: "/admins/users",
      params: query,
    });
  },
};

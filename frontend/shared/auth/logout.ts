// shared/auth/logout.ts
import { clearToken } from "@/shared/auth/token";

export function logoutAndRedirect() {
  clearToken();
  if (typeof window !== "undefined") {
    window.location.href = "/login";
  }
}

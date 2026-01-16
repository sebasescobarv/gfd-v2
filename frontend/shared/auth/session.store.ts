type Role = "admin_gfd" | "titular" | "operario";

export type SessionUser = {
  id: number;
  email: string;
  role: Role;
  is_active: boolean;
};

type SessionState = {
  token: string | null;
  user: SessionUser | null;
};

const TOKEN_KEY = "gfd_token";

export const session = {
  getToken(): string | null {
    if (typeof window === "undefined") return null;
    return localStorage.getItem(TOKEN_KEY);
  },

  setToken(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
  },

  clearToken() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

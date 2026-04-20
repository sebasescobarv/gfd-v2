import { getToken } from "@/shared/auth/token";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

if (!API_BASE_URL) {
  throw new Error("NEXT_PUBLIC_API_BASE_URL is not defined");
}

export type ApiError =
  | { kind: "Unauthorized"; status: 401; data?: any }
  | { kind: "Forbidden"; status: 403; data?: any }
  | {
      kind: "Validation";
      status: 422;
      fieldErrors: Record<string, string[]>;
      data?: any;
    }
  | { kind: "Server"; status: number; data?: any }
  | { kind: "Network"; message: string };

function toFieldErrorsFastAPI(data: any): Record<string, string[]> {
  const out: Record<string, string[]> = {};
  const detail = data?.detail;

  if (!Array.isArray(detail)) return out;

  for (const item of detail) {
    const loc = Array.isArray(item?.loc) ? item.loc : [];
    const field = loc.length >= 2 ? String(loc[loc.length - 1]) : "form";
    const msg = item?.msg ? String(item.msg) : "Invalid value";
    out[field] = out[field] ? [...out[field], msg] : [msg];
  }

  return out;
}

export async function apiFetch<T>(
  path: string,
  options: Omit<RequestInit, "body"> & {
    body?: BodyInit | Record<string, unknown> | unknown[] | null;
    token?: string;
    redirectOnForbidden?: boolean;
    redirectOnUnauthorized?: boolean;
  } = {}
): Promise<T> {
  const {
    token: tokenFromOptions,
    headers,
    redirectOnForbidden = true,
    redirectOnUnauthorized = true,
    ...rest
  } = options;

  const token =
    tokenFromOptions ??
    (typeof window !== "undefined" ? getToken() : undefined);

  const hasBody =
    "body" in rest && rest.body !== undefined && rest.body !== null;

  const normalizedBody =
    hasBody &&
    typeof rest.body !== "string" &&
    !(rest.body instanceof FormData)
      ? JSON.stringify(rest.body)
      : rest.body;

  let res: Response;
  try {
    res = await fetch(`${API_BASE_URL}${path}`, {
      ...rest,
      body: normalizedBody as BodyInit | null | undefined,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers || {}),
      },
    });
  } catch (e: any) {
    throw {
      kind: "Network",
      message: e?.message ?? "Network error",
    } satisfies ApiError;
  }

  const contentType = res.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await res.json()
    : null;

  if (res.ok) return data as T;

  if (res.status === 401) {
    if (typeof window !== "undefined" && redirectOnUnauthorized) {
      const { clearToken } = await import("@/shared/auth/token");
      clearToken();
      window.location.href = "/login";
    }

    throw { kind: "Unauthorized", status: 401, data } satisfies ApiError;
  }

  if (res.status === 403) {
    if (typeof window !== "undefined") {
      console.error("[apiFetch] 403 Forbidden", {
        url: res.url,
        path,
        data,
      });

      if (redirectOnForbidden) {
        window.location.href = "/unauthorized";
      }
    }

    throw { kind: "Forbidden", status: 403, data } satisfies ApiError;
  }

  if (res.status === 422) {
    throw {
      kind: "Validation",
      status: 422,
      fieldErrors: toFieldErrorsFastAPI(data),
      data,
    } satisfies ApiError;
  }

  throw { kind: "Server", status: res.status, data } satisfies ApiError;
}

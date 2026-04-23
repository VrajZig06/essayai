const RAW_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? "";
const API_BASE = RAW_BASE.replace(/\/$/, "");
const API_PREFIX = "/backend/api/v1";

const TOKEN_KEY = "essay_ai_token";
const USER_KEY = "essay_ai_user";

function decodeJwtPayload(token: string): { exp?: number } | null {
  if (typeof atob !== "function") return null;
  try {
    const [, payload] = token.split(".");
    if (!payload) return null;
    const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
    const padded = normalized.padEnd(Math.ceil(normalized.length / 4) * 4, "=");
    return JSON.parse(atob(padded)) as { exp?: number };
  } catch {
    return null;
  }
}

function isTokenExpired(token: string): boolean {
  const payload = decodeJwtPayload(token);
  return typeof payload?.exp === "number" && payload.exp * 1000 <= Date.now();
}

export interface StoredUser {
  id?: string | number;
  email: string;
  first_name?: string;
  last_name?: string;
  type?: string;
  [key: string]: unknown;
}

export const tokenStore = {
  get: () => {
    if (typeof window === "undefined") return null;
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token) return null;
    if (isTokenExpired(token)) {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
      return null;
    }
    return token;
  },
  set: (t: string) => localStorage.setItem(TOKEN_KEY, t),
  clear: () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export const userStore = {
  get: (): StoredUser | null => {
    if (typeof window === "undefined") return null;
    if (!tokenStore.get()) return null;
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as StoredUser;
    } catch {
      return null;
    }
  },
  set: (u: StoredUser) => localStorage.setItem(USER_KEY, JSON.stringify(u)),
};

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(message: string, status: number, data: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

type ReqOpts = {
  method?: string;
  body?: unknown;
  auth?: boolean;
  query?: Record<string, string | number | undefined>;
};

function buildUrl(path: string, query?: ReqOpts["query"]) {
  const url = new URL(`${API_BASE}${API_PREFIX}${path}`, API_BASE || window.location.origin);
  if (query) {
    Object.entries(query).forEach(([k, v]) => {
      if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
    });
  }
  return url.toString();
}

export async function api<T = unknown>(path: string, opts: ReqOpts = {}): Promise<T> {
  const { method = "GET", body, auth = true, query } = opts;
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    "ngrok-skip-browser-warning": "true",
  };
  if (auth) {
    const t = tokenStore.get();
    if (t) headers["Authorization"] = `Bearer ${t}`;
  }

  let res: Response;
  try {
    res = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch (e) {
    throw new ApiError(
      "Could not reach the server. Check your API URL / network.",
      0,
      e instanceof Error ? e.message : String(e),
    );
  }

  let data: unknown = null;
  const text = await res.text();
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    if (res.status === 401 && auth) {
      tokenStore.clear();
      if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
        window.location.href = "/login";
      }
    }
    const msg =
      (data && typeof data === "object" && "detail" in data && typeof (data as { detail: unknown }).detail === "string"
        ? (data as { detail: string }).detail
        : (data && typeof data === "object" && "message" in data && typeof (data as { message: unknown }).message === "string"
            ? (data as { message: string }).message
            : `Request failed (${res.status})`));
    throw new ApiError(msg, res.status, data);
  }

  // Unwrap standard envelope: { status, message, data: ... }
  if (
    data &&
    typeof data === "object" &&
    "data" in data &&
    "status" in data &&
    (data as { data: unknown }).data !== undefined
  ) {
    return (data as { data: T }).data;
  }

  return data as T;
}

// ===== Typed endpoints =====

export interface AuthResponse {
  access_token?: string;
  token?: string;
  token_type?: string;
  user?: StoredUser;
  [key: string]: unknown;
}

export const authApi = {
  register: (data: {
    first_name: string;
    last_name: string;
    email: string;
    password: string;
    type?: string;
  }) => api<unknown>("/users/", { method: "POST", auth: false, body: { type: "e", ...data } }),

  login: (data: { email: string; password: string }) =>
    api<AuthResponse>("/auth/login", { method: "POST", auth: false, body: data }),

  forgotPassword: (email: string) =>
    api<unknown>("/auth/forgot-password", { method: "POST", auth: false, body: { email } }),

  resetPassword: (token: string, new_password: string) =>
    api<unknown>("/auth/reset-password", {
      method: "POST",
      auth: false,
      body: { token, new_password },
    }),

  verifyEmail: (token: string) =>
    api<unknown>("/auth/verify-email", { method: "POST", auth: false, body: { token } }),

  changePassword: (current_password: string, new_password: string) =>
    api<unknown>("/auth/change-password", {
      method: "POST",
      body: { current_password, new_password },
    }),
};

export interface EssayEvaluation {
  id?: string | number;
  essay_text?: string;
  title?: string;
  overall_score?: number;
  score?: number;
  feedback?: string;
  created_at?: string;
  word_count?: number;
  evaluation?: Record<string, unknown>;
  scores?: Record<string, number>;
  categories?: Record<string, unknown>;
  [key: string]: unknown;
}

export interface DashboardData {
  total_essays?: number;
  average_score?: number;
  recent_essays?: EssayEvaluation[];
  [key: string]: unknown;
}

export const essayApi = {
  submit: (essay_text: string, title?: string) =>
    api<EssayEvaluation>("/essays/submit", {
      method: "POST",
      body: title ? { essay_text, title } : { essay_text },
    }),

  history: (limit = 10, offset = 0) =>
    api<EssayEvaluation[] | { items?: EssayEvaluation[]; results?: EssayEvaluation[]; total?: number }>(
      "/essays/history",
      { query: { limit, offset } },
    ),

  dashboard: () => api<DashboardData>("/essays/dashboard"),
};
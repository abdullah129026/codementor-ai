export type User = { id: string; email: string; display_name: string; plan: string };
export type Allowance = {
  questions_used: number;
  diagrams_used: number;
  sandbox_runs_used: number;
  credit_balance: number;
  rolled_credit_balance: number;
};
export type Me = { user: User; allowance: Allowance };

const API = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, {
      ...init,
      credentials: "include",
      headers: { "Content-Type": "application/json", ...init?.headers },
    });
  } catch {
    throw new ApiError(0, "Cannot reach the server. Check it is running, then try again.");
  }
  if (res.status === 204) return undefined as T;
  const body = await res.json().catch(() => null);
  if (!res.ok) {
    throw new ApiError(res.status, body?.error?.message ?? "Something went wrong. Try again.");
  }
  return body as T;
}

export const api = {
  me: () => request<Me>("/v1/auth/me"),
  login: (email: string, password: string) =>
    request<Me>("/v1/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  signup: (display_name: string, email: string, password: string) =>
    request<Me>("/v1/auth/signup", {
      method: "POST",
      body: JSON.stringify({ display_name, email, password }),
    }),
  logout: () => request<void>("/v1/auth/logout", { method: "POST" }),
};

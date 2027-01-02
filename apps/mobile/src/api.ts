import { Platform } from "react-native";
import * as SecureStore from "expo-secure-store";

declare const process: { env: Record<string, string | undefined> };

export type User = { id: string; email: string; display_name: string; plan: string };
export type Allowance = {
  questions_used: number;
  diagrams_used: number;
  sandbox_runs_used: number;
  credit_balance: number;
  rolled_credit_balance: number;
};
export type Me = { user: User; allowance: Allowance };

// Android emulator reaches the host machine at 10.0.2.2; a real phone needs
// EXPO_PUBLIC_API_URL set to the machine's LAN address.
const API =
  process.env.EXPO_PUBLIC_API_URL ??
  (Platform.OS === "android" ? "http://10.0.2.2:8000" : "http://localhost:8000");

const TOKEN_KEY = "codementor.session";

// ponytail: SecureStore on native, localStorage only for the Expo web build
// used to verify flows. Native token never touches plain storage.
export const tokenStore = {
  async get(): Promise<string | null> {
    if (Platform.OS === "web") return globalThis.localStorage?.getItem(TOKEN_KEY) ?? null;
    return SecureStore.getItemAsync(TOKEN_KEY);
  },
  async set(token: string) {
    if (Platform.OS === "web") globalThis.localStorage?.setItem(TOKEN_KEY, token);
    else await SecureStore.setItemAsync(TOKEN_KEY, token);
  },
  async clear() {
    if (Platform.OS === "web") globalThis.localStorage?.removeItem(TOKEN_KEY);
    else await SecureStore.deleteItemAsync(TOKEN_KEY);
  },
};

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function request<T>(path: string, init?: RequestInit, auth = false): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (auth) {
    const token = await tokenStore.get();
    if (token) headers.Authorization = `Bearer ${token}`;
  }
  let res: Response;
  try {
    res = await fetch(`${API}${path}`, { ...init, headers });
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

type AuthResponse = Me & { token: string };

export const api = {
  async login(email: string, password: string): Promise<Me> {
    const body = await request<AuthResponse>("/v1/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    await tokenStore.set(body.token);
    return body;
  },
  async signup(display_name: string, email: string, password: string): Promise<Me> {
    const body = await request<AuthResponse>("/v1/auth/signup", {
      method: "POST",
      body: JSON.stringify({ display_name, email, password }),
    });
    await tokenStore.set(body.token);
    return body;
  },
  me: () => request<Me>("/v1/auth/me", undefined, true),
  async logout() {
    await request<void>("/v1/auth/logout", { method: "POST" }, true).catch(() => undefined);
    await tokenStore.clear();
  },
};

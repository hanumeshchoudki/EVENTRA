import axios, { AxiosError } from "axios";

export const TOKEN_KEY = "eventra_token";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8000/api",
});

export function assetUrl(path: string | null | undefined): string | undefined {
  if (!path) return undefined;
  if (/^https?:\/\//i.test(path)) return path;
  const base = new URL(api.defaults.baseURL ?? "/api", window.location.origin);
  if (!base.pathname.endsWith("/")) base.pathname += "/";
  return new URL(path.replace(/^\/+/, ""), base).toString();
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

let onUnauthorized: (() => void) | null = null;
export function setUnauthorizedHandler(handler: (() => void) | null) {
  onUnauthorized = handler;
}

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    const url = error.config?.url ?? "";
    // A 401 on login/register just means wrong details, not an expired session.
    if (error.response?.status === 401 && !url.startsWith("/auth/login") && !url.startsWith("/auth/register")) {
      onUnauthorized?.();
    }
    return Promise.reject(error);
  },
);

/** Turn any error into a message a person can read. */
export function getErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (!error.response) return "Cannot reach the server. Check your connection and try again.";
  }
  return "Something went wrong. Please try again.";
}

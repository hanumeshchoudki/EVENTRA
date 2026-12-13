import type { AdminStats, Booking, EventInput, EventItem, SearchFilters, User } from "../types";
import { api } from "./client";

interface AuthResponse {
  access_token: string;
  user: User;
}

export const authApi = {
  register: (data: { name: string; email: string; password: string }) =>
    api.post<AuthResponse>("/auth/register", data).then((r) => r.data),
  login: (data: { email: string; password: string }) => api.post<AuthResponse>("/auth/login", data).then((r) => r.data),
  me: () => api.get<User>("/auth/me").then((r) => r.data),
};

/** Convert the filter form into query params. Dates are sent as UTC ISO strings. */
export function buildSearchParams(f: SearchFilters): Record<string, string> {
  const params: Record<string, string> = {};
  if (f.name.trim()) params.name = f.name.trim();
  if (f.venue.trim()) params.venue = f.venue.trim();
  if (f.category) params.category = f.category;
  if (f.from) params.start_date = new Date(`${f.from}T00:00:00`).toISOString();
  if (f.to) params.end_date = new Date(`${f.to}T23:59:59`).toISOString();
  if (f.minPrice !== "") params.min_price = f.minPrice;
  if (f.maxPrice !== "") params.max_price = f.maxPrice;
  return params;
}

export const eventsApi = {
  search: (filters: SearchFilters) =>
    api.get<EventItem[]>("/events/search", { params: buildSearchParams(filters) }).then((r) => r.data),
  get: (id: number) => api.get<EventItem>(`/events/${id}`).then((r) => r.data),
  create: (data: EventInput) => api.post<EventItem>("/events", data).then((r) => r.data),
  update: (id: number, data: Partial<EventInput>) => api.put<EventItem>(`/events/${id}`, data).then((r) => r.data),
  uploadImage: (id: number, image: File) =>
    api.put<{ image_url: string }>(`/events/${id}/image`, image, {
      headers: { "Content-Type": image.type },
    }).then((r) => r.data),
  remove: (id: number) => api.delete(`/events/${id}`).then(() => undefined),
  addSeats: (id: number, seats: number) =>
    api.post<EventItem>(`/events/${id}/add-seats`, { seats }).then((r) => r.data),
  book: (id: number, tickets: number) => api.post<Booking>(`/events/${id}/book`, { tickets }).then((r) => r.data),
};

export const bookingsApi = {
  mine: () => api.get<Booking[]>("/bookings/me").then((r) => r.data),
  cancel: (id: number) => api.post<Booking>(`/bookings/${id}/cancel`).then((r) => r.data),
  verify: (token: string) => api.get<TicketVerification>(`/bookings/verify/${encodeURIComponent(token)}`).then((r) => r.data),
};

export interface TicketVerification {
  valid: boolean;
  status: "confirmed" | "cancelled" | "invalid";
  event_name: string | null;
  event_starts_at: string | null;
  tickets: number | null;
}

export const adminApi = {
  stats: () => api.get<AdminStats>("/admin/stats").then((r) => r.data),
};

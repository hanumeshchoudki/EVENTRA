import type { BookingEvent, Category, EventItem } from "../types";

export function formatPrice(amount: number): string {
  if (amount === 0) return "Free";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** Dates arrive as UTC from the API and are shown in the viewer's local time. */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
}

export function formatStartsIn(iso: string, now: Date = new Date()): string {
  const remainingMs = new Date(iso).getTime() - now.getTime();
  if (remainingMs <= 0) return "Started";

  const days = Math.floor(remainingMs / 86_400_000);
  if (days > 0) return `Starts in ${days} day${days === 1 ? "" : "s"}`;

  const hours = Math.floor(remainingMs / 3_600_000);
  if (hours > 0) return `Starts in ${hours} hour${hours === 1 ? "" : "s"}`;

  const minutes = Math.max(1, Math.floor(remainingMs / 60_000));
  return `Starts in ${minutes} minute${minutes === 1 ? "" : "s"}`;
}

export function formatDay(iso: string): { day: string; month: string } {
  const d = new Date(iso);
  return {
    day: new Intl.DateTimeFormat("en-IN", { day: "2-digit" }).format(d),
    month: new Intl.DateTimeFormat("en-IN", { month: "short" }).format(d),
  };
}

export function hasStarted(event: Pick<EventItem | BookingEvent, "starts_at">, now: Date = new Date()): boolean {
  return new Date(event.starts_at) <= now;
}

export type Availability = "started" | "sold_out" | "low" | "open";

export function availability(event: EventItem, now: Date = new Date()): Availability {
  if (event.has_started || hasStarted(event, now)) return "started";
  if (event.seats_available <= 0) return "sold_out";
  if (event.seats_available <= 10) return "low";
  return "open";
}

export const isBookable = (event: EventItem, now?: Date) => {
  const state = availability(event, now);
  return state === "open" || state === "low";
};

/** A booking can be cancelled only while confirmed and before the event starts. */
export function canCancelBooking(booking: { status: string; event: BookingEvent }, now: Date = new Date()): boolean {
  return booking.status === "confirmed" && !hasStarted(booking.event, now);
}

/** Convert an ISO string to the value a <input type="datetime-local"> expects (local time). */
export function toLocalInputValue(iso: string): string {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export const categoryLabel = (c: Category) => c.charAt(0).toUpperCase() + c.slice(1);

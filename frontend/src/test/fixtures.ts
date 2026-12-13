import type { Booking, EventItem } from "../types";

const hours = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();

export const makeEvent = (over: Partial<EventItem> = {}): EventItem => ({
  id: 1, code: "EVT1", name: "Neon Nights", venue: "Palace Grounds", category: "concert", description: "",
  image_url: null, image_credit: null, image_source: null,
  starts_at: hours(48), price: 499, seats_available: 50, tickets_sold: 10, has_started: false, ...over,
});

export const makeBooking = (over: Partial<Booking> = {}, eventStartsInHours = 48): Booking => ({
  id: 1, reference: "EVT-ABCD2345", tickets: 2, unit_price: 499, total_price: 998, status: "confirmed",
  booked_at: hours(-1), cancelled_at: null, can_cancel: true,
  event: { id: 1, code: "EVT1", name: "Neon Nights", venue: "Palace Grounds", category: "concert", starts_at: hours(eventStartsInHours), image_url: null },
  verification_token: "mock-token",
  ...over,
});

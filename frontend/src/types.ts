export type Role = "user" | "admin";
export type Category = "concert" | "conference" | "sports" | "theatre" | "comedy" | "workshop";
export const CATEGORIES: Category[] = ["concert", "conference", "sports", "theatre", "comedy", "workshop"];

export interface User {
  id: number;
  name: string;
  email: string;
  role: Role;
}

export interface EventItem {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  description: string;
  image_url: string | null;
  image_credit: string | null;
  image_source: string | null;
  starts_at: string;
  price: number;
  seats_available: number;
  tickets_sold: number;
  has_started: boolean;
}

export interface EventInput {
  code: string;
  name: string;
  venue: string;
  category: Category;
  description: string;
  starts_at: string;
  price: number;
  seats_available: number;
  image_credit?: string;
  image_source?: string;
}

export interface BookingEvent {
  id: number;
  code: string;
  name: string;
  venue: string;
  category: Category;
  starts_at: string;
  image_url: string | null;
}

export interface Booking {
  id: number;
  reference: string;
  event: BookingEvent;
  tickets: number;
  unit_price: number;
  total_price: number;
  status: "confirmed" | "cancelled";
  booked_at: string;
  cancelled_at: string | null;
  can_cancel: boolean;
  verification_token: string;
}

export interface SearchFilters {
  name: string;
  venue: string;
  category: Category | "";
  from: string; // yyyy-mm-dd
  to: string; // yyyy-mm-dd
  minPrice: string;
  maxPrice: string;
}

export interface AdminStats {
  totals: {
    events: number;
    confirmed_bookings: number;
    cancelled_bookings: number;
    tickets_sold: number;
    revenue: number;
    seats_available: number;
  };
  events: { id: number; code: string; name: string; tickets_sold: number; revenue: number; seats_available: number }[];
}

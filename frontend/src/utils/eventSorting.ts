import type { EventItem } from "../types";

export type EventSortOption = "soonest" | "priceAsc" | "priceDesc" | "mostBooked";
const SORT_OPTIONS: readonly string[] = ["soonest", "priceAsc", "priceDesc", "mostBooked"];

export function isEventSortOption(value: string): value is EventSortOption {
  return SORT_OPTIONS.includes(value);
}

function compareStartsAt(left: EventItem, right: EventItem): number {
  const difference = new Date(left.starts_at).getTime() - new Date(right.starts_at).getTime();
  return difference || left.id - right.id;
}

export function sortEvents(events: EventItem[], option: EventSortOption): EventItem[] {
  return [...events].sort((left, right) => {
    if (option === "priceAsc") return left.price - right.price || compareStartsAt(left, right);
    if (option === "priceDesc") return right.price - left.price || compareStartsAt(left, right);
    if (option === "mostBooked") return right.tickets_sold - left.tickets_sold || compareStartsAt(left, right);
    return compareStartsAt(left, right);
  });
}

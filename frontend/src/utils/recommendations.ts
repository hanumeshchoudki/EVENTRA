import type { Category, EventItem } from "../types";

export function getRelatedEvents(
  events: EventItem[],
  currentEventId: number,
  category: Category,
  now: Date = new Date(),
  limit = 3,
): EventItem[] {
  if (!Number.isInteger(limit) || limit < 0) throw new RangeError("Recommendation limit must be a non-negative integer.");

  return events
    .filter((event) =>
      event.id !== currentEventId
      && event.category === category
      && new Date(event.starts_at).getTime() > now.getTime(),
    )
    .slice(0, limit);
}

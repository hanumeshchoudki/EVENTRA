import type { SearchFilters } from "../types";

export type QuickFilter = "today" | "weekend" | "next7Days" | "free";
export type QuickFilterPatch = Partial<Pick<SearchFilters, "from" | "to" | "maxPrice">>;

function toDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDays(date: Date, count: number): Date {
  const result = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  result.setDate(result.getDate() + count);
  return result;
}

export function getQuickFilterPatch(filter: QuickFilter, now: Date = new Date()): QuickFilterPatch {
  if (filter === "free") return { maxPrice: "0" };

  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (filter === "today") {
    const date = toDateInputValue(today);
    return { from: date, to: date };
  }
  if (filter === "next7Days") {
    return { from: toDateInputValue(today), to: toDateInputValue(addDays(today, 6)) };
  }

  const day = today.getDay();
  const daysToSaturday = day === 0 ? -1 : (6 - day + 7) % 7;
  const saturday = addDays(today, daysToSaturday);
  return { from: toDateInputValue(saturday), to: toDateInputValue(addDays(saturday, 1)) };
}

export function isQuickFilterActive(filter: QuickFilter, filters: SearchFilters, now: Date = new Date()): boolean {
  const patch = getQuickFilterPatch(filter, now);
  return Object.entries(patch).every(([key, value]) => filters[key as keyof SearchFilters] === value);
}

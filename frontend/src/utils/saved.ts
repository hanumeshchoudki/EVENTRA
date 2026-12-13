export const SAVED_EVENTS_KEY = "eventra_saved_events";
export const SAVED_EVENTS_CHANGED_EVENT = "eventra:saved-events-changed";

export function parseSavedEventIds(serialized: string | null): number[] {
  if (serialized === null) return [];
  const parsed: unknown = JSON.parse(serialized);
  if (!Array.isArray(parsed)) throw new TypeError("Saved event data must be a list.");
  return [...new Set(parsed.filter((id): id is number => Number.isSafeInteger(id) && id > 0))];
}

export function getSavedEventIds(storage: Storage = window.localStorage): number[] {
  return parseSavedEventIds(storage.getItem(SAVED_EVENTS_KEY));
}

export function isEventSaved(eventId: number, storage: Storage = window.localStorage): boolean {
  return getSavedEventIds(storage).includes(eventId);
}

export function toggleSavedEvent(eventId: number, storage: Storage = window.localStorage): boolean {
  if (!Number.isSafeInteger(eventId) || eventId < 1) throw new RangeError("Event ID must be a positive integer.");

  const current = getSavedEventIds(storage);
  const isSaved = current.includes(eventId);
  const next = isSaved ? current.filter((id) => id !== eventId) : [...current, eventId];
  storage.setItem(SAVED_EVENTS_KEY, JSON.stringify(next));
  window.dispatchEvent(new window.Event(SAVED_EVENTS_CHANGED_EVENT));
  return !isSaved;
}

export function filterSavedEvents<T extends { id: number }>(events: T[], savedIds: number[]): T[] {
  const saved = new Set(savedIds);
  return events.filter((event) => saved.has(event.id));
}

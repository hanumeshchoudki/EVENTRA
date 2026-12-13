import {
  filterSavedEvents,
  getSavedEventIds,
  parseSavedEventIds,
  SAVED_EVENTS_CHANGED_EVENT,
  toggleSavedEvent,
} from "../utils/saved";

class MemoryStorage implements Storage {
  private readonly values = new Map<string, string>();

  get length() {
    return this.values.size;
  }

  clear() {
    this.values.clear();
  }

  getItem(key: string) {
    return this.values.get(key) ?? null;
  }

  key(index: number) {
    return [...this.values.keys()][index] ?? null;
  }

  removeItem(key: string) {
    this.values.delete(key);
  }

  setItem(key: string, value: string) {
    this.values.set(key, String(value));
  }
}

describe("saved event utilities", () => {
  let storage: Storage;

  beforeEach(() => {
    storage = new MemoryStorage();
  });

  it("parses, deduplicates, and validates saved event IDs", () => {
    expect(parseSavedEventIds(null)).toEqual([]);
    expect(parseSavedEventIds("[4,4,0,-1,\"5\",7]")).toEqual([4, 7]);
    expect(() => parseSavedEventIds("{")).toThrow();
  });

  it("saves and removes IDs in localStorage and announces changes", () => {
    const changed = vi.fn();
    window.addEventListener(SAVED_EVENTS_CHANGED_EVENT, changed);

    expect(toggleSavedEvent(4, storage)).toBe(true);
    expect(getSavedEventIds(storage)).toEqual([4]);
    expect(toggleSavedEvent(4, storage)).toBe(false);
    expect(getSavedEventIds(storage)).toEqual([]);
    expect(changed).toHaveBeenCalledTimes(2);

    window.removeEventListener(SAVED_EVENTS_CHANGED_EVENT, changed);
  });

  it("filters only the API events whose IDs are saved", () => {
    const events = [{ id: 1, name: "One" }, { id: 2, name: "Two" }];
    expect(filterSavedEvents(events, [2])).toEqual([{ id: 2, name: "Two" }]);
  });

  it("rejects invalid event IDs instead of storing them", () => {
    expect(() => toggleSavedEvent(0, storage)).toThrow("positive integer");
  });
});

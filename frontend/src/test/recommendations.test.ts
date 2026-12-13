import { makeEvent } from "./fixtures";
import { getRelatedEvents } from "../utils/recommendations";

describe("getRelatedEvents", () => {
  const now = new Date("2027-01-01T00:00:00.000Z");
  const events = [
    makeEvent({ id: 1, starts_at: "2027-01-02T00:00:00.000Z", category: "concert" }),
    makeEvent({ id: 2, starts_at: "2027-01-03T00:00:00.000Z", category: "concert" }),
    makeEvent({ id: 3, starts_at: "2027-01-04T00:00:00.000Z", category: "concert" }),
    makeEvent({ id: 4, starts_at: "2027-01-05T00:00:00.000Z", category: "concert" }),
    makeEvent({ id: 5, starts_at: "2027-01-05T00:00:00.000Z", category: "sports" }),
    makeEvent({ id: 6, starts_at: "2026-12-31T23:59:00.000Z", category: "concert" }),
  ];

  it("excludes the current, past, and different-category events and limits to three", () => {
    expect(getRelatedEvents(events, 1, "concert", now).map((event) => event.id)).toEqual([2, 3, 4]);
  });

  it("returns no related events when none match", () => {
    expect(getRelatedEvents(events, 1, "workshop", now)).toEqual([]);
  });

  it("rejects a negative limit", () => {
    expect(() => getRelatedEvents(events, 1, "concert", now, -1)).toThrow("non-negative integer");
  });
});

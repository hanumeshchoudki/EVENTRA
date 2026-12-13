import { makeEvent } from "./fixtures";
import { isEventSortOption, sortEvents } from "../utils/eventSorting";

describe("sortEvents", () => {
  const events = [
    makeEvent({ id: 1, starts_at: "2027-01-03T10:00:00Z", price: 250, tickets_sold: 20 }),
    makeEvent({ id: 2, starts_at: "2027-01-01T10:00:00Z", price: 500, tickets_sold: 5 }),
    makeEvent({ id: 3, starts_at: "2027-01-02T10:00:00Z", price: 100, tickets_sold: 50 }),
  ];

  it("sorts by soonest by default and does not mutate the source array", () => {
    const result = sortEvents(events, "soonest");
    expect(result.map((event) => event.id)).toEqual([2, 3, 1]);
    expect(events.map((event) => event.id)).toEqual([1, 2, 3]);
  });

  it("sorts prices in both directions", () => {
    expect(sortEvents(events, "priceAsc").map((event) => event.id)).toEqual([3, 1, 2]);
    expect(sortEvents(events, "priceDesc").map((event) => event.id)).toEqual([2, 1, 3]);
  });

  it("sorts by real tickets_sold values", () => {
    expect(sortEvents(events, "mostBooked").map((event) => event.id)).toEqual([3, 1, 2]);
  });

  it("recognizes only supported sort options", () => {
    expect(isEventSortOption("priceAsc")).toBe(true);
    expect(isEventSortOption("unknown")).toBe(false);
  });
});

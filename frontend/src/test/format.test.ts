import { buildSearchParams } from "../api/services";
import { availability, canCancelBooking, formatPrice, isBookable, toLocalInputValue } from "../utils/format";
import { EMPTY_FILTERS } from "../components/FilterBar";
import { makeBooking, makeEvent } from "./fixtures";

describe("availability rules", () => {
  it("is open when seats remain and the event is in the future", () => {
    expect(availability(makeEvent())).toBe("open");
    expect(isBookable(makeEvent())).toBe(true);
  });
  it("is low with 10 or fewer seats", () => {
    expect(availability(makeEvent({ seats_available: 3 }))).toBe("low");
    expect(isBookable(makeEvent({ seats_available: 3 }))).toBe(true);
  });
  it("is sold out at zero seats", () => {
    expect(availability(makeEvent({ seats_available: 0 }))).toBe("sold_out");
    expect(isBookable(makeEvent({ seats_available: 0 }))).toBe(false);
  });
  it("is started when the time has passed, even if the server flag is stale", () => {
    const past = new Date(Date.now() - 1000).toISOString();
    expect(availability(makeEvent({ starts_at: past, has_started: false }))).toBe("started");
    expect(availability(makeEvent({ has_started: true }))).toBe("started");
  });
});

describe("canCancelBooking", () => {
  it("allows confirmed bookings before the event starts", () => {
    expect(canCancelBooking(makeBooking())).toBe(true);
  });
  it("blocks cancelled bookings and started events", () => {
    expect(canCancelBooking(makeBooking({ status: "cancelled" }))).toBe(false);
    expect(canCancelBooking(makeBooking({}, -1))).toBe(false);
  });
});

describe("formatting and params", () => {
  it("shows free events as Free and prices in rupees", () => {
    expect(formatPrice(0)).toBe("Free");
    expect(formatPrice(1499)).toContain("1,499");
  });
  it("builds only the filters that are set", () => {
    expect(buildSearchParams(EMPTY_FILTERS)).toEqual({});
    const params = buildSearchParams({ ...EMPTY_FILTERS, name: " rock ", category: "concert", minPrice: "0", maxPrice: "500" });
    expect(params).toEqual({ name: "rock", category: "concert", min_price: "0", max_price: "500" });
  });
  it("sends date filters as ISO strings covering the whole day", () => {
    const params = buildSearchParams({ ...EMPTY_FILTERS, from: "2027-01-10", to: "2027-01-12" });
    expect(new Date(params.start_date).getTime()).toBeLessThan(new Date(params.end_date).getTime());
    expect(params.start_date).toMatch(/Z$/);
  });
  it("round-trips a date into a datetime-local value", () => {
    expect(toLocalInputValue("2027-01-10T10:30:00.000Z")).toMatch(/^2027-01-1\dT\d\d:\d\d$/);
  });
});

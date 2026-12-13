import { formatStartsIn } from "../utils/format";

describe("formatStartsIn", () => {
  const now = new Date("2027-01-01T00:00:00.000Z");

  it("formats upcoming events in days and hours", () => {
    expect(formatStartsIn("2027-01-04T00:00:00.000Z", now)).toBe("Starts in 3 days");
    expect(formatStartsIn("2027-01-01T05:00:00.000Z", now)).toBe("Starts in 5 hours");
  });

  it("uses singular units and a minimum one-minute countdown", () => {
    expect(formatStartsIn("2027-01-01T01:00:00.000Z", now)).toBe("Starts in 1 hour");
    expect(formatStartsIn("2027-01-01T00:00:01.000Z", now)).toBe("Starts in 1 minute");
  });

  it("marks events that have started", () => {
    expect(formatStartsIn("2026-12-31T23:59:59.000Z", now)).toBe("Started");
    expect(formatStartsIn(now.toISOString(), now)).toBe("Started");
  });
});

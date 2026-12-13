import { createIcs } from "../utils/ics";

describe("createIcs", () => {
  const event = {
    id: 42,
    name: "Live, Loud; Tonight",
    starts_at: "2027-01-02T03:04:05.000+05:30",
    venue: "Hall A, South; Wing",
    description: "Doors open\\nBring a ticket",
  };
  const now = new Date("2026-12-12T10:20:30.000Z");

  it("creates a calendar event with UTC times and escaped text", () => {
    const ics = createIcs(event, now);
    expect(ics).toContain("BEGIN:VCALENDAR\r\n");
    expect(ics).toContain("UID:eventra-42@eventra.local\r\n");
    expect(ics).toContain("DTSTAMP:20261212T102030Z\r\n");
    expect(ics).toContain("DTSTART:20270101T213405Z\r\n");
    expect(ics).toContain("SUMMARY:Live\\, Loud\\; Tonight\r\n");
    expect(ics).toContain("LOCATION:Hall A\\, South\\; Wing\r\n");
    expect(ics).toContain("DESCRIPTION:Doors open\\\\nBring a ticket\r\n");
    expect(ics.endsWith("END:VCALENDAR\r\n")).toBe(true);
  });

  it("folds long UTF-8 lines to at most 75 octets", () => {
    const ics = createIcs({ ...event, name: "ライブ".repeat(40) }, now);
    for (const line of ics.split("\r\n")) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75);
    }
  });

  it("rejects invalid event start times", () => {
    expect(() => createIcs({ ...event, starts_at: "not-a-date" }, now)).toThrow("event start time is invalid");
  });
});

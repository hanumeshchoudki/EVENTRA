import { EMPTY_FILTERS } from "../components/FilterBar";
import { getQuickFilterPatch, isQuickFilterActive } from "../utils/quickFilters";

describe("quick event filters", () => {
  it("limits Today to the current local date", () => {
    const now = new Date(2026, 11, 12, 14, 30);
    expect(getQuickFilterPatch("today", now)).toEqual({ from: "2026-12-12", to: "2026-12-12" });
  });

  it("uses the current Saturday and Sunday for the weekend", () => {
    const saturday = new Date(2026, 11, 12, 9);
    expect(getQuickFilterPatch("weekend", saturday)).toEqual({ from: "2026-12-12", to: "2026-12-13" });
    const sunday = new Date(2026, 11, 13, 9);
    expect(getQuickFilterPatch("weekend", sunday)).toEqual({ from: "2026-12-12", to: "2026-12-13" });
  });

  it("covers seven calendar days including today", () => {
    expect(getQuickFilterPatch("next7Days", new Date(2026, 11, 12))).toEqual({
      from: "2026-12-12",
      to: "2026-12-18",
    });
  });

  it("sets the maximum price to zero for free events", () => {
    expect(getQuickFilterPatch("free")).toEqual({ maxPrice: "0" });
  });

  it("marks a quick filter active only when its values match", () => {
    const now = new Date(2026, 11, 12);
    const todayFilters = { ...EMPTY_FILTERS, ...getQuickFilterPatch("today", now) };
    expect(isQuickFilterActive("today", todayFilters, now)).toBe(true);
    expect(isQuickFilterActive("today", EMPTY_FILTERS, now)).toBe(false);
  });
});

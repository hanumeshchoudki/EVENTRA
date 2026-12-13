import { getMapSearchUrl } from "../utils/maps";

describe("getMapSearchUrl", () => {
  it("encodes the venue into a Google Maps search URL", () => {
    const venue = "Hall & Gardens, Bengaluru";
    const url = new URL(getMapSearchUrl(venue));

    expect(url.origin).toBe("https://www.google.com");
    expect(url.pathname).toBe("/maps/search/");
    expect(url.searchParams.get("api")).toBe("1");
    expect(url.searchParams.get("query")).toBe(venue);
    expect(url.search).toContain("%26");
  });
});

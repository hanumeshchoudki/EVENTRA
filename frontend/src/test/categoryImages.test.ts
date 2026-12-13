import { eventFallbackImage } from "../utils/categoryImages";

describe("eventFallbackImage", () => {
  it("uses event-specific photos for the FastAPI workshop and 10K", () => {
    expect(eventFallbackImage("CODE-006", "workshop")).toBe("/images/event-fastapi-workshop.jpg");
    expect(eventFallbackImage("RUN-008", "sports")).toBe("/images/event-cubbon-park-10k.jpg");
  });

  it("uses the category photo for other events", () => {
    expect(eventFallbackImage("OTHER", "workshop")).toBe("/images/category-workshop.webp");
    expect(eventFallbackImage("OTHER", "concert")).toBe("/images/category-concert.webp");
  });
});

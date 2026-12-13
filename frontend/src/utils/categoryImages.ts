import type { Category } from "../types";

export const CATEGORY_IMAGES: Record<Category, { src: string; alt: string }> = {
  concert: { src: "/images/category-concert.webp", alt: "Concert stage lit in warm yellow light" },
  conference: { src: "/images/category-conference.webp", alt: "Speaker addressing a conference audience" },
  sports: { src: "/images/category-sports.webp", alt: "Football match underway in a packed stadium" },
  theatre: { src: "/images/category-theatre.webp", alt: "Three performers silhouetted against red theatre curtains" },
  comedy: { src: "/images/category-comedy.webp", alt: "Performer speaking into a microphone on stage" },
  workshop: { src: "/images/category-workshop.webp", alt: "Artist painting at a creative workshop" },
};

const EVENT_IMAGE_FALLBACKS: Record<string, string> = {
  "CODE-006": "/images/event-fastapi-workshop.jpg",
  "RUN-008": "/images/event-cubbon-park-10k.jpg",
};

export function eventFallbackImage(code: string, category: Category): string {
  return EVENT_IMAGE_FALLBACKS[code] ?? CATEGORY_IMAGES[category].src;
}

import type { Category } from "../types";
import { eventFallbackImage } from "../utils/categoryImages";

export function CategoryArt({
  category,
  eventCode,
  className = "aspect-video",
  imageUrl,
}: {
  category: Category;
  eventCode?: string;
  className?: string;
  imageUrl?: string | null;
}) {
  return (
    <div className={`relative isolate overflow-hidden bg-gray-200 ${className}`} aria-hidden="true">
      <img
        src={imageUrl ?? eventFallbackImage(eventCode ?? "", category)}
        alt=""
        width={1200}
        height={800}
        loading="lazy"
        onError={(event) => { event.currentTarget.style.display = "none"; }}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </div>
  );
}

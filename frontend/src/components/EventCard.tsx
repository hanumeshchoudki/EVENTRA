import { Clock, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import type { EventItem } from "../types";
import { availability, categoryLabel, formatDateTime, formatDay, formatPrice, formatStartsIn } from "../utils/format";
import { CategoryArt } from "./CategoryArt";
import { SaveEventButton } from "./SaveEventButton";
import { SeatMeter } from "./SeatMeter";

interface Props {
  event: EventItem;
  onBook: (event: EventItem) => void;
  isSaved?: boolean;
  onToggleSaved?: () => void;
}

const BUTTON_LABEL = { open: "Book", low: "Book", sold_out: "Sold out", started: "Started" } as const;

export function EventCard({ event, onBook, isSaved = false, onToggleSaved = () => undefined }: Props) {
  const state = availability(event);
  const bookable = state === "open" || state === "low";
  const { day, month } = formatDay(event.starts_at);

  return (
    <article className="card flex flex-col overflow-hidden transition-all duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md">
      <div className="relative">
        <CategoryArt category={event.category} eventCode={event.code} imageUrl={event.image_url} />
        <div className="absolute left-4 top-4 rounded-xl border border-gray-200 bg-white px-3 py-1.5 text-center leading-none text-black shadow-sm">
          <div className="font-display text-xl font-bold">{day}</div>
          <div className="mt-1 text-xs text-gray-700">{month}</div>
        </div>
        <span className="absolute right-4 top-4 rounded-full bg-black px-3 py-1 text-xs font-medium text-white">
          {categoryLabel(event.category)}
        </span>
        <SaveEventButton
          eventId={event.id}
          eventName={event.name}
          isSaved={isSaved}
          onToggle={onToggleSaved}
          className="absolute bottom-3 right-3 z-10 rounded-full border-gray-200 bg-white text-black hover:bg-gray-100"
        />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg font-bold leading-snug">
          <Link to={`/events/${event.id}`} className="hover:text-gray-700">
            {event.name}
          </Link>
        </h3>
        <ul className="space-y-1.5 text-sm text-gray-700">
          <li className="flex items-center gap-2">
            <MapPin size={15} aria-hidden /> {event.venue}
          </li>
          <li className="flex items-center gap-2">
            <Clock size={15} aria-hidden /> {formatDateTime(event.starts_at)}
          </li>
          <li className="font-medium text-gray-700">{formatStartsIn(event.starts_at)}</li>
        </ul>
        <SeatMeter available={event.seats_available} sold={event.tickets_sold} />
        <div className="mt-auto flex items-center justify-between gap-3 pt-2">
          <span className="font-display text-xl font-bold">{formatPrice(event.price)}</span>
          <div className="flex gap-2">
            <Link to={`/events/${event.id}`} className="btn-ghost px-3">
              Details
            </Link>
            <button
              type="button"
              className="btn-primary"
              disabled={!bookable}
              onClick={() => onBook(event)}
              aria-label={bookable ? `Book tickets for ${event.name}` : `${BUTTON_LABEL[state]}: ${event.name}`}
            >
              {BUTTON_LABEL[state]}
            </button>
          </div>
        </div>
      </div>
    </article>
  );
}

export function EventCardSkeleton() {
  return (
    <div className="card overflow-hidden" aria-hidden="true">
      <div className="aspect-video bg-gray-100" />
      <div className="space-y-4 p-5">
        <div className="h-5 w-3/4 rounded bg-gray-200" />
        <div className="h-4 w-2/3 rounded bg-gray-100" />
        <div className="h-4 w-1/2 rounded bg-gray-100" />
        <div className="pt-3">
          <div className="mb-2 h-3 w-1/3 rounded bg-gray-100" />
          <div className="h-1.5 rounded-full bg-gray-200/80" />
        </div>
        <div className="flex items-center justify-between pt-2">
          <div className="h-6 w-20 rounded bg-gray-200" />
          <div className="h-10 w-32 rounded-xl bg-gray-200" />
        </div>
      </div>
    </div>
  );
}

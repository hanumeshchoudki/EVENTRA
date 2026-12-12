import { Clock, MapPin } from "lucide-react";
import { Link } from "react-router-dom";
import type { EventItem } from "../types";
import { availability, categoryLabel, formatDateTime, formatDay, formatPrice } from "../utils/format";
import { CategoryArt } from "./CategoryArt";
import { SeatMeter } from "./SeatMeter";

interface Props {
  event: EventItem;
  onBook: (event: EventItem) => void;
}

const BUTTON_LABEL = { open: "Book", low: "Book", sold_out: "Sold out", started: "Started" } as const;

export function EventCard({ event, onBook }: Props) {
  const state = availability(event);
  const bookable = state === "open" || state === "low";
  const { day, month } = formatDay(event.starts_at);

  return (
    <article className="card flex flex-col overflow-hidden transition-colors hover:border-violet-500/60">
      <div className="relative">
        <CategoryArt category={event.category} />
        <div className="absolute left-4 top-4 rounded-xl bg-navy-950/80 px-3 py-1.5 text-center leading-none">
          <div className="font-display text-xl font-bold">{day}</div>
          <div className="mt-1 text-xs text-violet-300">{month}</div>
        </div>
        <span className="absolute right-4 top-4 rounded-full bg-navy-950/80 px-3 py-1 text-xs font-medium">
          {categoryLabel(event.category)}
        </span>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg font-bold leading-snug">
          <Link to={`/events/${event.id}`} className="hover:text-violet-300">
            {event.name}
          </Link>
        </h3>
        <ul className="space-y-1.5 text-sm text-mute">
          <li className="flex items-center gap-2">
            <MapPin size={15} aria-hidden /> {event.venue}
          </li>
          <li className="flex items-center gap-2">
            <Clock size={15} aria-hidden /> {formatDateTime(event.starts_at)}
          </li>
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

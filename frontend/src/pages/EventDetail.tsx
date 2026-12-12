import { ArrowLeft, Clock, Flame, MapPin } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { eventsApi } from "../api/services";
import { BookingForm } from "../components/BookingForm";
import { CategoryArt } from "../components/CategoryArt";
import { SeatMeter } from "../components/SeatMeter";
import { ErrorState, Spinner } from "../components/StateViews";
import { useToast } from "../context/ToastContext";
import { usePolling } from "../hooks/usePolling";
import type { Booking, EventItem } from "../types";
import { availability, categoryLabel, formatDateTime, formatPrice } from "../utils/format";

export default function EventDetail() {
  const { id } = useParams();
  const eventId = Number(id);
  const navigate = useNavigate();
  const toast = useToast();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setEvent(await eventsApi.get(eventId));
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, [eventId]);

  useEffect(() => {
    setEvent(null);
    void load();
  }, [load]);

  usePolling(() => void load(), 10_000, !!event);

  if (!Number.isInteger(eventId)) return <ErrorState message="This event link is not valid." />;
  if (error && !event) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!event) return <Spinner label="Loading event" />;

  const state = availability(event);
  const bookable = state === "open" || state === "low";

  function handleBooked(booking: Booking) {
    toast("success", `Booked! Reference ${booking.reference}`);
    navigate(`/tickets/${booking.id}`);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <Link to="/events" className="mb-6 inline-flex items-center gap-2 text-sm text-mute hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> All events
      </Link>

      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <CategoryArt category={event.category} className="h-52" />
            <div className="space-y-5 p-6">
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="rounded-full bg-violet-500/20 px-3 py-1 text-violet-200">{categoryLabel(event.category)}</span>
                <span className="text-mute">Code {event.code}</span>
                {event.tickets_sold > 0 && (
                  <span className="inline-flex items-center gap-1 text-amber-300">
                    <Flame size={15} aria-hidden /> {event.tickets_sold} tickets booked
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-extrabold sm:text-4xl">{event.name}</h1>
              <ul className="space-y-2 text-mute">
                <li className="flex items-center gap-2"><MapPin size={18} aria-hidden /> {event.venue}</li>
                <li className="flex items-center gap-2"><Clock size={18} aria-hidden /> {formatDateTime(event.starts_at)}</li>
              </ul>
              {event.description && <p className="max-w-prose leading-relaxed text-ink/90">{event.description}</p>}
            </div>
          </div>
        </div>

        <aside className="card h-fit space-y-5 p-6 lg:sticky lg:top-24" aria-label="Book tickets">
          <div className="flex items-baseline justify-between">
            <span className="text-sm text-mute">Price per ticket</span>
            <span className="font-display text-3xl font-extrabold">{formatPrice(event.price)}</span>
          </div>
          <SeatMeter available={event.seats_available} sold={event.tickets_sold} />
          {bookable ? (
            <BookingForm event={event} onBooked={handleBooked} onStale={() => void load()} />
          ) : (
            <p role="status" className="rounded-xl border border-navy-600 bg-navy-900 px-4 py-3 text-sm text-mute">
              {state === "started" ? "This event has already started, so booking is closed." : "This event is sold out. Check back in case seats are added."}
            </p>
          )}
        </aside>
      </div>
    </div>
  );
}

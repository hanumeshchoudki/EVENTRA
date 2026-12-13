import { ArrowLeft, Clock, Flame, MapPin } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { eventsApi } from "../api/services";
import { BookingForm } from "../components/BookingForm";
import { AddToCalendarButton } from "../components/AddToCalendarButton";
import { ShareEventButton } from "../components/ShareEventButton";
import { SaveEventButton } from "../components/SaveEventButton";
import { CategoryArt } from "../components/CategoryArt";
import { SeatMeter } from "../components/SeatMeter";
import { ErrorState, Spinner } from "../components/StateViews";
import { EventCard } from "../components/EventCard";
import { EMPTY_FILTERS } from "../components/FilterBar";
import { useToast } from "../context/ToastContext";
import { usePolling } from "../hooks/usePolling";
import { useSavedEventIds } from "../hooks/useSavedEventIds";
import type { Booking, EventItem } from "../types";
import { availability, categoryLabel, formatDateTime, formatPrice, formatStartsIn } from "../utils/format";
import { getMapSearchUrl } from "../utils/maps";
import { getRelatedEvents } from "../utils/recommendations";

export default function EventDetail() {
  const { id } = useParams();
  const eventId = Number(id);
  const navigate = useNavigate();
  const toast = useToast();
  const { savedEventIds, error: savedError, toggle: toggleSaved } = useSavedEventIds();
  const [event, setEvent] = useState<EventItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [relatedEvents, setRelatedEvents] = useState<EventItem[]>([]);
  const [relatedError, setRelatedError] = useState<string | null>(null);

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

  useEffect(() => {
    if (!event) return;
    let active = true;
    setRelatedEvents([]);
    setRelatedError(null);
    eventsApi
      .search({ ...EMPTY_FILTERS, category: event.category })
      .then((events) => {
        if (active) setRelatedEvents(getRelatedEvents(events, event.id, event.category));
      })
      .catch((reason) => {
        if (active) setRelatedError(getErrorMessage(reason));
      });
    return () => {
      active = false;
    };
  }, [event?.id, event?.category]);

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

  function handleSavedToggle(savedEventId: number, eventName: string) {
    const saved = toggleSaved(savedEventId);
    if (saved === null) toast("error", "Saved events could not be updated in this browser.");
    else toast("success", saved ? `${eventName} saved` : `${eventName} removed from saved events`);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 pb-[22rem] sm:px-6 sm:py-10 sm:pb-[22rem] lg:pb-10">
      <Link to="/events" className="mb-6 inline-flex items-center gap-2 text-sm text-gray-700 hover:text-black">
        <ArrowLeft size={16} aria-hidden /> All events
      </Link>

      <section className="relative isolate overflow-hidden rounded-3xl border border-gray-200 bg-white" aria-labelledby="event-title">
        <CategoryArt category={event.category} eventCode={event.code} imageUrl={event.image_url} className="h-64 sm:h-80 lg:h-[26rem]" />
        <div aria-hidden="true" className="absolute inset-0 bg-black/55" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-8">
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="rounded-full border border-white/30 bg-black/70 px-3 py-1 text-white">
              {categoryLabel(event.category)}
            </span>
            <span className="rounded-full border border-white/30 bg-black/70 px-3 py-1 text-white">
              Code {event.code}
            </span>
            <span className="rounded-full border border-white/30 bg-black/70 px-3 py-1 text-white">
              {formatStartsIn(event.starts_at)}
            </span>
            {event.tickets_sold > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full border border-white/30 bg-black/70 px-3 py-1 text-amber-200">
                <Flame size={15} aria-hidden /> {event.tickets_sold} tickets booked
              </span>
            )}
          </div>
          <h1 id="event-title" className="max-w-4xl text-3xl font-extrabold leading-tight text-white sm:text-4xl lg:text-5xl">
            {event.name}
          </h1>
        </div>
      </section>
      {event.image_url && event.image_credit && event.image_source && (
        <p className="mt-2 text-right text-xs text-gray-700">
          Photo by <a href={event.image_source} className="underline decoration-black underline-offset-2 hover:text-black">{event.image_credit}</a>
        </p>
      )}

      <div className="mt-8 grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-8">
        <section className="card space-y-6 p-5 sm:p-7" aria-labelledby="event-details-heading">
          <div>
            <h2 id="event-details-heading" className="text-2xl font-bold">Event details</h2>
            {event.description && (
              <p className="mt-4 max-w-prose whitespace-pre-line leading-relaxed text-gray-700">{event.description}</p>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4">
              <MapPin className="mt-0.5 shrink-0 text-gray-700" size={19} aria-hidden />
              <div className="min-w-0">
                <p className="text-sm text-gray-600">Venue</p>
                <p className="mt-1 break-words font-semibold">{event.venue}</p>
                <a
                  href={getMapSearchUrl(event.venue)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-flex rounded text-sm font-medium text-black underline underline-offset-2 hover:text-gray-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-black"
                >
                  View on map
                </a>
              </div>
            </div>
            <div className="flex items-start gap-3 rounded-2xl border border-gray-200 bg-gray-50 p-4">
              <Clock className="mt-0.5 shrink-0 text-gray-700" size={19} aria-hidden />
              <div className="min-w-0">
                <p className="text-sm text-gray-600">Date and time</p>
                <p className="mt-1 font-semibold">{formatDateTime(event.starts_at)}</p>
              </div>
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-3">
            <SaveEventButton
              eventId={event.id}
              eventName={event.name}
              isSaved={savedEventIds.includes(event.id)}
              onToggle={() => handleSavedToggle(event.id, event.name)}
              showLabel
            />
            <AddToCalendarButton event={event} />
            <ShareEventButton event={event} />
          </div>
          {savedError && <p role="alert" className="text-sm text-red-700">{savedError}</p>}
        </section>

        <aside className="fixed inset-x-0 bottom-0 z-30 max-h-[45vh] overflow-y-auto rounded-t-2xl border border-gray-200 bg-white p-4 shadow-lg lg:sticky lg:inset-x-auto lg:top-24 lg:bottom-auto lg:z-auto lg:max-h-none lg:overflow-visible lg:rounded-xl lg:p-6 lg:shadow-none" aria-label="Book tickets">
          <div>
            <p className="text-sm text-gray-600">Price per ticket</p>
            <p className="mt-1 font-display text-3xl font-extrabold">{formatPrice(event.price)}</p>
          </div>
          <SeatMeter available={event.seats_available} sold={event.tickets_sold} />
          {bookable ? (
            <BookingForm event={event} onBooked={handleBooked} onStale={() => void load()} />
          ) : (
            <p role="status" className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-3 text-sm text-gray-700">
              {state === "started" ? "This event has already started, so booking is closed." : "This event is sold out. Check back in case seats are added."}
            </p>
          )}
        </aside>
      </div>
      {relatedError && <p role="status" className="mt-8 text-sm text-red-700">Related events could not be loaded: {relatedError}</p>}
      {relatedEvents.length > 0 && (
        <section className="mt-12" aria-labelledby="related-events-heading">
          <h2 id="related-events-heading" className="mb-5 text-2xl font-bold">You might also like</h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedEvents.map((relatedEvent) => (
              <EventCard
                key={relatedEvent.id}
                event={relatedEvent}
                onBook={(selectedEvent) => navigate(`/events/${selectedEvent.id}`)}
                isSaved={savedEventIds.includes(relatedEvent.id)}
                onToggleSaved={() => handleSavedToggle(relatedEvent.id, relatedEvent.name)}
              />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { eventsApi } from "../api/services";
import { BookingForm } from "../components/BookingForm";
import { EventCard } from "../components/EventCard";
import { EMPTY_FILTERS, FilterBar } from "../components/FilterBar";
import { Modal } from "../components/Modal";
import { EmptyState, ErrorState, Spinner } from "../components/StateViews";
import { useToast } from "../context/ToastContext";
import { useDebounced } from "../hooks/useDebounced";
import { usePolling } from "../hooks/usePolling";
import type { Booking, EventItem, SearchFilters } from "../types";

export default function Events() {
  const navigate = useNavigate();
  const toast = useToast();
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const debounced = useDebounced(filters);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const requestId = useRef(0);

  const load = useCallback(async () => {
    const id = ++requestId.current;
    try {
      const data = await eventsApi.search(debounced);
      if (id === requestId.current) {
        setEvents(data);
        setError(null);
      }
    } catch (err) {
      if (id === requestId.current) setError(getErrorMessage(err));
    }
  }, [debounced]);

  useEffect(() => {
    setEvents(null);
    void load();
  }, [load]);

  // Live availability: refresh quietly every 15 seconds.
  usePolling(() => void load(), 15_000);

  const selected = events?.find((e) => e.id === selectedId) ?? null;
  const filtersActive = Object.values(debounced).some((v) => v !== "");

  function handleBooked(booking: Booking) {
    setSelectedId(null);
    toast("success", `Booked! Reference ${booking.reference}`);
    navigate(`/tickets/${booking.id}`);
  }

  return (
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Upcoming events</h1>
        <p className="mt-2 text-mute">Seat counts update automatically while you browse.</p>
      </div>

      <FilterBar filters={filters} onChange={setFilters} />

      {error && !events ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : events === null ? (
        <Spinner label="Finding events" />
      ) : events.length === 0 ? (
        <EmptyState
          title={filtersActive ? "No events match these filters" : "No upcoming events yet"}
          message={filtersActive ? "Try a wider date range or clear some filters." : "Check back soon. New events are added regularly."}
          action={filtersActive ? <button type="button" className="btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</button> : undefined}
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} onBook={(e) => setSelectedId(e.id)} />
          ))}
        </div>
      )}

      {selected && (
        <Modal title={`Book: ${selected.name}`} onClose={() => setSelectedId(null)}>
          <BookingForm event={selected} onBooked={handleBooked} onStale={() => void load()} />
        </Modal>
      )}
    </div>
  );
}

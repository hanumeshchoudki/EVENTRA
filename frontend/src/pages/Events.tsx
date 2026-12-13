import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { eventsApi } from "../api/services";
import { BookingForm } from "../components/BookingForm";
import { EventCard, EventCardSkeleton } from "../components/EventCard";
import { EMPTY_FILTERS, EventSearchBar, FilterBar } from "../components/FilterBar";
import { Modal } from "../components/Modal";
import { EmptyState, ErrorState } from "../components/StateViews";
import { useToast } from "../context/ToastContext";
import { useDebounced } from "../hooks/useDebounced";
import { usePolling } from "../hooks/usePolling";
import { useSavedEventIds } from "../hooks/useSavedEventIds";
import { getQuickFilterPatch, isQuickFilterActive, type QuickFilter } from "../utils/quickFilters";
import { isEventSortOption, sortEvents, type EventSortOption } from "../utils/eventSorting";
import { filterSavedEvents } from "../utils/saved";
import type { Booking, EventItem, SearchFilters } from "../types";

const QUICK_FILTERS: { key: QuickFilter; label: string }[] = [
  { key: "today", label: "Today" },
  { key: "weekend", label: "This weekend" },
  { key: "next7Days", label: "Next 7 days" },
  { key: "free", label: "Free" },
];

export default function Events() {
  const navigate = useNavigate();
  const toast = useToast();
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const debounced = useDebounced(filters);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [sortOption, setSortOption] = useState<EventSortOption>("soonest");
  const [savedOnly, setSavedOnly] = useState(false);
  const { savedEventIds, error: savedError, toggle: toggleSaved } = useSavedEventIds();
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
  const sortedEvents = useMemo(() => sortEvents(events ?? [], sortOption), [events, sortOption]);
  const visibleEvents = useMemo(
    () => savedOnly ? filterSavedEvents(sortedEvents, savedEventIds) : sortedEvents,
    [savedEventIds, savedOnly, sortedEvents],
  );
  const filtersActive = Object.values(debounced).some((v) => v !== "");

  function handleBooked(booking: Booking) {
    setSelectedId(null);
    toast("success", `Booked! Reference ${booking.reference}`);
    navigate(`/tickets/${booking.id}`);
  }

  function applyQuickFilter(filter: QuickFilter) {
    setFilters((current) => ({ ...current, ...getQuickFilterPatch(filter) }));
  }

  function handleSavedToggle(event: EventItem) {
    const saved = toggleSaved(event.id);
    if (saved === null) {
      toast("error", "Saved events could not be updated in this browser.");
    } else {
      toast("success", saved ? `${event.name} saved` : `${event.name} removed from saved events`);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="mb-6">
        <p className="mb-2 text-sm font-medium text-gray-600">Find something to look forward to</p>
        <h1 className="text-3xl font-extrabold sm:text-4xl">Upcoming events</h1>
        <p className="mt-2 text-gray-700">Explore live music, theatre, sport, and more.</p>
      </div>

      <div className="sticky top-16 z-30 -mx-4 border-y border-gray-200 bg-white px-4 py-3 sm:-mx-6 sm:px-6 lg:rounded-2xl">
        <div className="mx-auto max-w-7xl">
          <EventSearchBar filters={filters} onChange={setFilters} />
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Quick event filters">
            {QUICK_FILTERS.map(({ key, label }) => {
              const active = isQuickFilterActive(key, filters);
              return (
                <button
                  key={key}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyQuickFilter(key)}
                  className={`rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 ${
                    active
                      ? "border-black bg-black text-white"
                      : "border-gray-200 bg-white text-gray-700 hover:border-black hover:bg-gray-50"
                  }`}
                >
                  {label}
                </button>
              );
            })}
            <button
              type="button"
              aria-pressed={savedOnly}
              onClick={() => setSavedOnly((current) => !current)}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gray-700 ${
                savedOnly
                  ? "border-black bg-black text-white"
                  : "border-gray-200 bg-white text-gray-700 hover:border-black hover:bg-gray-50"
              }`}
            >
              Saved
            </button>
          </div>
          {savedError && <p role="alert" className="mt-2 text-sm text-red-700">{savedError}</p>}
        </div>
      </div>

      <div className="mt-4">
        <FilterBar filters={filters} onChange={setFilters} />
      </div>

      <div className="mt-6 flex justify-end">
        <label htmlFor="event-sort" className="sr-only">Sort events</label>
        <select
          id="event-sort"
          className="input w-full max-w-56"
          value={sortOption}
          onChange={(event) => {
            if (isEventSortOption(event.target.value)) setSortOption(event.target.value);
          }}
        >
          <option value="soonest">Soonest</option>
          <option value="priceAsc">Price: low to high</option>
          <option value="priceDesc">Price: high to low</option>
          <option value="mostBooked">Most booked</option>
        </select>
      </div>

      <section className="mt-8" aria-label="Event results">
        {error && !events ? (
          <ErrorState message={error} onRetry={() => void load()} />
        ) : events === null ? (
          <div role="status">
            <span className="sr-only">Finding events...</span>
            <div aria-hidden="true" className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
              {Array.from({ length: 6 }, (_, index) => <EventCardSkeleton key={index} />)}
            </div>
          </div>
        ) : visibleEvents.length === 0 ? (
          <EmptyState
            title={savedOnly ? "No saved events match these filters" : filtersActive ? "No events match these filters" : "No upcoming events yet"}
            message={savedOnly
              ? "Save events with the heart button to find them here."
              : filtersActive ? "Try a wider date range or clear some filters." : "Check back soon. New events are added regularly."}
            action={savedOnly
              ? <button type="button" className="btn-ghost" onClick={() => setSavedOnly(false)}>Show all events</button>
              : filtersActive ? <button type="button" className="btn-ghost" onClick={() => setFilters(EMPTY_FILTERS)}>Clear filters</button> : undefined}
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
            {visibleEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                onBook={(e) => setSelectedId(e.id)}
                isSaved={savedEventIds.includes(event.id)}
                onToggleSaved={() => handleSavedToggle(event)}
              />
            ))}
          </div>
        )}
      </section>

      {selected && (
        <Modal title={`Book: ${selected.name}`} onClose={() => setSelectedId(null)}>
          <BookingForm event={selected} onBooked={handleBooked} onStale={() => void load()} />
        </Modal>
      )}
    </div>
  );
}

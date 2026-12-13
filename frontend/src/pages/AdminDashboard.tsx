import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { assetUrl, getErrorMessage } from "../api/client";
import { adminApi, eventsApi } from "../api/services";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EMPTY_FILTERS } from "../components/FilterBar";
import { Modal } from "../components/Modal";
import { EmptyState, ErrorState, Spinner } from "../components/StateViews";
import { useToast } from "../context/ToastContext";
import type { AdminStats, EventItem } from "../types";
import { eventFallbackImage } from "../utils/categoryImages";
import { formatDateTime, formatPrice } from "../utils/format";

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card min-w-0 p-4 sm:p-5">
      <p className="min-h-10 text-sm leading-5 text-mute">{label}</p>
      <p className="mt-2 break-words font-display text-2xl font-extrabold leading-tight sm:text-3xl">{value}</p>
    </div>
  );
}

function AddSeatsDialog({ event, onClose, onDone }: { event: EventItem; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [value, setValue] = useState("10");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const seats = Number(value);
  const valid = Number.isInteger(seats) && seats >= 1;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!valid) return;
    setBusy(true);
    setError(null);
    try {
      await eventsApi.addSeats(event.id, seats);
      toast("success", `Added ${seats} seats to ${event.name}`);
      onDone();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal title={`Add seats: ${event.name}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-gray-600">Currently {event.seats_available} seats available.</p>
        <div>
          <label htmlFor="seats" className="label">Seats to add</label>
          <input id="seats" type="number" min={1} step={1} className="input" value={value} onChange={(e) => setValue(e.target.value)} />
          {!valid && <p className="mt-1.5 text-xs text-red-700">Enter a whole number of 1 or more.</p>}
        </div>
        {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <button type="submit" className="btn-primary w-full" disabled={!valid || busy}>{busy ? "Adding..." : "Add seats"}</button>
      </form>
    </Modal>
  );
}

export default function AdminDashboard() {
  const toast = useToast();
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [events, setEvents] = useState<EventItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [seatsFor, setSeatsFor] = useState<EventItem | null>(null);
  const [toDelete, setToDelete] = useState<EventItem | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [s, e] = await Promise.all([adminApi.stats(), eventsApi.search(EMPTY_FILTERS)]);
      setStats(s);
      setEvents(e);
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmDelete() {
    if (!toDelete) return;
    setBusy(true);
    try {
      await eventsApi.remove(toDelete.id);
      toast("success", `Deleted ${toDelete.name}`);
    } catch (err) {
      toast("error", getErrorMessage(err));
    } finally {
      setBusy(false);
      setToDelete(null);
      void load();
    }
  }

  if (error && !stats) return <ErrorState message={error} onRetry={() => void load()} />;
  if (!stats || !events) return <Spinner label="Loading dashboard" />;

  const revenueById = new Map(stats.events.map((e) => [e.id, e.revenue]));
  const t = stats.totals;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50 px-4 py-8 sm:px-6 sm:py-10">
      <div className="mx-auto max-w-7xl space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-sm font-medium text-gray-600">Event operations</p>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Admin dashboard</h1>
          <p className="mt-2 text-gray-600">Manage events and review booking totals.</p>
        </div>
        <Link to="/admin/events/new" className="btn-primary"><Plus size={16} aria-hidden /> New event</Link>
      </div>

      <section aria-label="Booking and event totals" className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Events" value={t.events} />
        <StatCard label="Confirmed bookings" value={t.confirmed_bookings} />
        <StatCard label="Cancelled bookings" value={t.cancelled_bookings} />
        <StatCard label="Tickets sold" value={t.tickets_sold} />
        <StatCard label="Revenue" value={formatPrice(t.revenue)} />
        <StatCard label="Seats open (upcoming)" value={t.seats_available} />
      </section>

      <section aria-label="Upcoming events">
        <h2 className="mb-4 text-xl font-bold">Upcoming events</h2>
        {events.length === 0 ? (
          <EmptyState title="No upcoming events" message="Create your first event to start selling tickets."
                      action={<Link to="/admin/events/new" className="btn-primary">New event</Link>} />
        ) : (
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[56rem] text-left text-sm">
              <caption className="sr-only">Upcoming events, seating, sales, and event actions</caption>
              <thead className="border-b border-gray-200 bg-gray-100 text-gray-600">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Event</th>
                  <th scope="col" className="px-4 py-3 font-medium">Starts</th>
                  <th scope="col" className="px-4 py-3 font-medium">Price</th>
                  <th scope="col" className="px-4 py-3 font-medium">Seats left</th>
                  <th scope="col" className="px-4 py-3 font-medium">Sold</th>
                  <th scope="col" className="px-4 py-3 font-medium">Revenue</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e.id} className="border-b border-gray-200 transition-colors last:border-0 hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <img
                          src={assetUrl(e.image_url) ?? eventFallbackImage(e.code, e.category)}
                          alt=""
                          width={1200}
                          height={800}
                          loading="lazy"
                          className="h-11 w-11 shrink-0 rounded-lg object-cover"
                        />
                        <div>
                          <div className="font-semibold">{e.name}</div>
                          <div className="text-xs text-gray-600">{e.code} · {e.venue}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">{formatDateTime(e.starts_at)}</td>
                    <td className="px-4 py-3">{formatPrice(e.price)}</td>
                    <td className="px-4 py-3">{e.seats_available}</td>
                    <td className="px-4 py-3">{e.tickets_sold}</td>
                    <td className="px-4 py-3">{formatPrice(revenueById.get(e.id) ?? 0)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-2">
                        <button type="button" className="btn-ghost px-3 py-1.5" onClick={() => setSeatsFor(e)} aria-label={`Add seats to ${e.name}`}>
                          <Plus size={14} aria-hidden /> Seats
                        </button>
                        <Link to={`/admin/events/${e.id}/edit`} className="btn-ghost px-3 py-1.5" aria-label={`Edit ${e.name}`}>
                          <Pencil size={14} aria-hidden /> Edit
                        </Link>
                        <button type="button" className="btn-danger px-3 py-1.5" onClick={() => setToDelete(e)} aria-label={`Delete ${e.name}`}>
                          <Trash2 size={14} aria-hidden /> Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {seatsFor && <AddSeatsDialog event={seatsFor} onClose={() => setSeatsFor(null)} onDone={() => { setSeatsFor(null); void load(); }} />}
      {toDelete && (
        <ConfirmDialog title="Delete this event?" message={`${toDelete.name} will be removed. Events with confirmed bookings can't be deleted.`}
                       confirmLabel="Delete event" busy={busy} onConfirm={() => void confirmDelete()} onClose={() => setToDelete(null)} />
      )}
      </div>
    </div>
  );
}

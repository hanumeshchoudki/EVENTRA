import { Pencil, Plus, Trash2 } from "lucide-react";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { adminApi, eventsApi } from "../api/services";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EMPTY_FILTERS } from "../components/FilterBar";
import { Modal } from "../components/Modal";
import { EmptyState, ErrorState, Spinner } from "../components/StateViews";
import { useToast } from "../context/ToastContext";
import type { AdminStats, EventItem } from "../types";
import { formatDateTime, formatPrice } from "../utils/format";

function StatCard({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="card p-5">
      <p className="text-sm text-mute">{label}</p>
      <p className="mt-1 font-display text-3xl font-extrabold">{value}</p>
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
        <p className="text-sm text-mute">Currently {event.seats_available} seats available.</p>
        <div>
          <label htmlFor="seats" className="label">Seats to add</label>
          <input id="seats" type="number" min={1} step={1} className="input" value={value} onChange={(e) => setValue(e.target.value)} />
          {!valid && <p className="mt-1.5 text-xs text-red-300">Enter a whole number of 1 or more.</p>}
        </div>
        {error && <p role="alert" className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200">{error}</p>}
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
    <div className="mx-auto max-w-7xl space-y-8 px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">Admin dashboard</h1>
          <p className="mt-2 text-mute">Figures come straight from confirmed bookings.</p>
        </div>
        <Link to="/admin/events/new" className="btn-primary"><Plus size={16} aria-hidden /> New event</Link>
      </div>

      <section aria-label="Totals" className="grid grid-cols-2 gap-4 lg:grid-cols-6">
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
              <thead className="border-b border-navy-700 text-mute">
                <tr>
                  <th className="px-4 py-3 font-medium">Event</th>
                  <th className="px-4 py-3 font-medium">Starts</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Seats left</th>
                  <th className="px-4 py-3 font-medium">Sold</th>
                  <th className="px-4 py-3 font-medium">Revenue</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {events.map((e) => (
                  <tr key={e.id} className="border-b border-navy-700/60 last:border-0">
                    <td className="px-4 py-3">
                      <div className="font-semibold">{e.name}</div>
                      <div className="text-xs text-mute">{e.code} · {e.venue}</div>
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
  );
}

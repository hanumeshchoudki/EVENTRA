import { CalendarDays, MapPin, TicketCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { bookingsApi } from "../api/services";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState, ErrorState, Spinner } from "../components/StateViews";
import { useToast } from "../context/ToastContext";
import type { Booking } from "../types";
import { canCancelBooking, formatDateTime, formatPrice } from "../utils/format";

export function BookingRow({ booking, onCancel }: { booking: Booking; onCancel: (b: Booking) => void }) {
  const cancellable = canCancelBooking(booking);
  const cancelled = booking.status === "cancelled";
  return (
    <li className={`card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between ${cancelled ? "opacity-75" : ""}`}>
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-lg font-bold">{booking.event.name}</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${cancelled ? "bg-red-500/15 text-red-200" : "bg-emerald-500/15 text-emerald-200"}`}>
            {cancelled ? "Cancelled" : "Confirmed"}
          </span>
        </div>
        <p className="flex items-center gap-2 text-sm text-mute"><CalendarDays size={15} aria-hidden /> {formatDateTime(booking.event.starts_at)}</p>
        <p className="flex items-center gap-2 text-sm text-mute"><MapPin size={15} aria-hidden /> {booking.event.venue}</p>
        <p className="text-sm text-mute">
          {booking.tickets} ticket{booking.tickets === 1 ? "" : "s"} · {formatPrice(booking.total_price)} · Ref {booking.reference}
        </p>
      </div>
      <div className="flex gap-2">
        <Link to={`/tickets/${booking.id}`} className="btn-ghost">
          <TicketCheck size={16} aria-hidden /> View ticket
        </Link>
        {cancellable && (
          <button type="button" className="btn-danger" onClick={() => onCancel(booking)}>
            Cancel
          </button>
        )}
      </div>
    </li>
  );
}

export default function MyBookings() {
  const toast = useToast();
  const [bookings, setBookings] = useState<Booking[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [toCancel, setToCancel] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setBookings(await bookingsApi.mine());
      setError(null);
    } catch (err) {
      setError(getErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function confirmCancel() {
    if (!toCancel) return;
    setBusy(true);
    try {
      await bookingsApi.cancel(toCancel.id);
      toast("success", "Booking cancelled. Your seats were released.");
    } catch (err) {
      toast("error", getErrorMessage(err));
    } finally {
      setBusy(false);
      setToCancel(null);
      void load();
    }
  }

  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-10 sm:px-6">
      <div>
        <h1 className="text-3xl font-extrabold sm:text-4xl">My bookings</h1>
        <p className="mt-2 text-mute">Your tickets and booking history.</p>
      </div>

      {error && !bookings ? (
        <ErrorState message={error} onRetry={() => void load()} />
      ) : bookings === null ? (
        <Spinner label="Loading your bookings" />
      ) : bookings.length === 0 ? (
        <EmptyState title="No bookings yet" message="When you book an event, your ticket will show up here."
                    action={<Link to="/events" className="btn-primary">Browse events</Link>} />
      ) : (
        <ul className="space-y-4">
          {bookings.map((b) => (
            <BookingRow key={b.id} booking={b} onCancel={setToCancel} />
          ))}
        </ul>
      )}

      {toCancel && (
        <ConfirmDialog
          title="Cancel this booking?"
          message={`${toCancel.tickets} ticket${toCancel.tickets === 1 ? "" : "s"} for ${toCancel.event.name} will be cancelled and the seats released. This can't be undone.`}
          confirmLabel="Cancel booking"
          busy={busy}
          onConfirm={() => void confirmCancel()}
          onClose={() => setToCancel(null)}
        />
      )}
    </div>
  );
}

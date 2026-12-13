import { CalendarDays, MapPin, TicketCheck } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { assetUrl, getErrorMessage } from "../api/client";
import { bookingsApi } from "../api/services";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { EmptyState, ErrorState, Spinner } from "../components/StateViews";
import { useToast } from "../context/ToastContext";
import type { Booking } from "../types";
import { eventFallbackImage } from "../utils/categoryImages";
import { canCancelBooking, formatDateTime, formatPrice } from "../utils/format";

export function BookingRow({ booking, onCancel }: { booking: Booking; onCancel: (b: Booking) => void }) {
  const cancellable = canCancelBooking(booking);
  const cancelled = booking.status === "cancelled";
  return (
    <li className="card flex flex-col gap-5 p-4 transition-shadow hover:shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-5">
      <div className="flex min-w-0 items-start gap-4">
        <img
          src={assetUrl(booking.event.image_url) ?? eventFallbackImage(booking.event.code, booking.event.category)}
          alt=""
          width={1200}
          height={800}
          loading="lazy"
          className="h-20 w-20 shrink-0 rounded-xl object-cover sm:h-24 sm:w-24"
        />
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-bold leading-snug">{booking.event.name}</h2>
            <span className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${cancelled ? "border-gray-200 bg-gray-100 text-gray-700" : "border-green-200 bg-green-50 text-green-700"}`}>
              {cancelled ? "Cancelled" : "Confirmed"}
            </span>
          </div>
          <p className="flex items-center gap-2 text-sm text-mute"><CalendarDays size={15} aria-hidden /> {formatDateTime(booking.event.starts_at)}</p>
          <p className="flex items-center gap-2 text-sm text-mute"><MapPin size={15} aria-hidden /> {booking.event.venue}</p>
          <p className="break-all text-sm text-mute">
            {booking.tickets} ticket{booking.tickets === 1 ? "" : "s"} · {formatPrice(booking.total_price)} · Ref {booking.reference}
          </p>
        </div>
      </div>
      <div className="flex shrink-0 gap-2 sm:justify-end">
        <Link to={`/tickets/${booking.id}`} className="btn-ghost flex-1 sm:flex-none">
          <TicketCheck size={16} aria-hidden /> View ticket
        </Link>
        {cancellable && (
          <button type="button" className="btn-danger flex-1 sm:flex-none" onClick={() => onCancel(booking)}>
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
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-4xl space-y-8">
        <div>
          <h1 className="text-3xl font-extrabold sm:text-4xl">My bookings</h1>
          <p className="mt-2 text-gray-600">Your tickets and booking history.</p>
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
      </div>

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

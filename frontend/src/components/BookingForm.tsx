import { Minus, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { eventsApi } from "../api/services";
import { getErrorMessage } from "../api/client";
import type { Booking, EventItem } from "../types";
import { formatPrice } from "../utils/format";

interface Props {
  event: EventItem;
  onBooked: (booking: Booking) => void;
  /** Called when the server says the seat count changed, so the parent can refresh. */
  onStale?: () => void;
}

export function BookingForm({ event, onBooked, onStale }: Props) {
  const [quantity, setQuantity] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const max = Math.max(event.seats_available, 1);
  // If seats drop while the form is open (live updates), keep the choice valid.
  useEffect(() => setQuantity((q) => Math.min(q, max)), [max]);

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      onBooked(await eventsApi.book(event.id, quantity));
    } catch (err) {
      setError(getErrorMessage(err));
      onStale?.();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <p className="label" id={`qty-label-${event.id}`}>
        Number of tickets
      </p>
      <div className="flex items-center gap-3" role="group" aria-labelledby={`qty-label-${event.id}`}>
        <button
          type="button"
          className="btn-ghost h-11 w-11 px-0"
          onClick={() => setQuantity((q) => Math.max(1, q - 1))}
          disabled={quantity <= 1 || busy}
          aria-label="Fewer tickets"
        >
          <Minus size={18} aria-hidden />
        </button>
        <output className="w-12 text-center font-display text-2xl font-bold" aria-live="polite">
          {quantity}
        </output>
        <button
          type="button"
          className="btn-ghost h-11 w-11 px-0"
          onClick={() => setQuantity((q) => Math.min(max, q + 1))}
          disabled={quantity >= max || busy}
          aria-label="More tickets"
        >
          <Plus size={18} aria-hidden />
        </button>
        <span className="text-xs text-gray-600">{event.seats_available} available</span>
      </div>

      <dl className="my-5 flex items-center justify-between border-t border-gray-200 pt-4 text-sm">
        <dt className="text-gray-700">
          {quantity} x {formatPrice(event.price)}
        </dt>
        <dd className="font-display text-2xl font-bold">{formatPrice(event.price * quantity)}</dd>
      </dl>

      {error && (
        <p role="alert" className="mb-3 rounded-lg border border-red-300 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}
      <button type="button" className="btn-primary w-full" onClick={submit} disabled={busy || event.seats_available < 1}>
        {busy ? "Booking..." : "Confirm booking"}
      </button>
    </div>
  );
}

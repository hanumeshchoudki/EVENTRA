import { CheckCircle2, XCircle } from "lucide-react";
import type { Booking } from "../types";
import { formatDateTime } from "../utils/format";

/** History built only from real timestamps on the booking record. */
export function BookingTimeline({ booking }: { booking: Booking }) {
  const steps = [
    { label: "Booking confirmed", at: booking.booked_at, ok: true },
    ...(booking.cancelled_at ? [{ label: "Booking cancelled, seats released", at: booking.cancelled_at, ok: false }] : []),
  ];
  return (
    <ol className="space-y-4" aria-label="Booking history">
      {steps.map((s) => (
        <li key={s.label} className="flex items-start gap-3">
          {s.ok ? (
            <CheckCircle2 className="mt-0.5 text-emerald-300" size={20} aria-hidden />
          ) : (
            <XCircle className="mt-0.5 text-red-300" size={20} aria-hidden />
          )}
          <div>
            <p className="font-medium">{s.label}</p>
            <p className="text-sm text-mute">{formatDateTime(s.at)}</p>
          </div>
        </li>
      ))}
    </ol>
  );
}

import type { Booking } from "../types";
import { categoryLabel, formatDateTime, formatPrice } from "../utils/format";
import { CategoryArt } from "./CategoryArt";

/** Decorative barcode drawn from the booking reference (not a scannable code). */
function Barcode({ value }: { value: string }) {
  let x = 0;
  const bars = [...value].flatMap((ch, i) => {
    const code = ch.charCodeAt(0);
    return [0, 1, 2].map((k) => {
      const w = ((code >> k) & 3) + 1;
      const bar = { x, w, key: `${i}-${k}` };
      x += w + 2;
      return bar;
    });
  });
  return (
    <svg viewBox={`0 0 ${x} 40`} className="h-10 w-full" preserveAspectRatio="none" aria-hidden>
      {bars.map((b) => (
        <rect key={b.key} x={b.x} y={0} width={b.w} height={40} fill="currentColor" />
      ))}
    </svg>
  );
}

export function Ticket({ booking }: { booking: Booking }) {
  const cancelled = booking.status === "cancelled";
  return (
    <article
      aria-label={`Ticket ${booking.reference}`}
      className={`relative overflow-hidden rounded-3xl border border-navy-600 bg-navy-800 shadow-glow ${cancelled ? "opacity-70" : ""}`}
    >
      <div className="grid md:grid-cols-[1fr_14rem]">
        <div>
          <CategoryArt category={booking.event.category} className="h-24" />
          <div className="space-y-4 p-6">
            <p className="text-sm text-violet-300">{categoryLabel(booking.event.category)}</p>
            <h2 className="text-2xl font-extrabold leading-tight">{booking.event.name}</h2>
            <dl className="grid grid-cols-2 gap-x-6 gap-y-3 text-sm">
              <div>
                <dt className="text-mute">Venue</dt>
                <dd className="font-medium">{booking.event.venue}</dd>
              </div>
              <div>
                <dt className="text-mute">Date and time</dt>
                <dd className="font-medium">{formatDateTime(booking.event.starts_at)}</dd>
              </div>
              <div>
                <dt className="text-mute">Tickets</dt>
                <dd className="font-medium">{booking.tickets}</dd>
              </div>
              <div>
                <dt className="text-mute">Total paid</dt>
                <dd className="font-medium">
                  {formatPrice(booking.total_price)}
                  <span className="text-mute"> ({booking.tickets} x {formatPrice(booking.unit_price)})</span>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        {/* Perforated stub */}
        <div className="relative flex flex-col justify-between gap-5 border-t-2 border-dashed border-navy-600 bg-navy-900/60 p-6 md:border-l-2 md:border-t-0">
          <span className="absolute -top-3 left-1/2 hidden h-6 w-6 -translate-x-1/2 rounded-full bg-navy-950 max-md:block" aria-hidden />
          <span className="absolute -left-3 top-1/2 hidden h-6 w-6 -translate-y-1/2 rounded-full bg-navy-950 md:block" aria-hidden />
          <div>
            <p className="text-xs text-mute">Booking reference</p>
            <p className="mt-1 break-all font-display text-xl font-extrabold tracking-wider">{booking.reference}</p>
          </div>
          <div className={cancelled ? "text-mute" : "text-violet-300"}>
            <Barcode value={booking.reference} />
          </div>
          <span
            className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
              cancelled ? "bg-red-500/15 text-red-200" : "bg-emerald-500/15 text-emerald-200"
            }`}
          >
            {cancelled ? "Cancelled" : "Confirmed"}
          </span>
        </div>
      </div>
    </article>
  );
}

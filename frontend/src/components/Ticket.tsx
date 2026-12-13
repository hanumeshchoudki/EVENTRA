import type { Booking } from "../types";
import { QRCodeCanvas } from "qrcode.react";
import type { Ref } from "react";
import { categoryLabel, formatDateTime, formatPrice, formatStartsIn } from "../utils/format";
import { getTicketVerificationUrl } from "../utils/ticketVerification";
import { CategoryArt } from "./CategoryArt";

export function Ticket({ booking, qrCanvasRef }: { booking: Booking; qrCanvasRef?: Ref<HTMLCanvasElement> }) {
  const cancelled = booking.status === "cancelled";
  const verificationUrl = getTicketVerificationUrl(
    booking.verification_token,
    window.location.origin,
    import.meta.env.VITE_PUBLIC_APP_URL,
  );
  return (
    <article
      aria-label={`Ticket ${booking.reference}`}
      className="print-ticket relative overflow-hidden rounded-3xl border border-gray-200 bg-white print:rounded-none print:border-0"
    >
      <header className="relative">
        <CategoryArt category={booking.event.category} eventCode={booking.event.code} imageUrl={booking.event.image_url} className="h-44 sm:h-52" />
        <div aria-hidden="true" className="absolute inset-0 bg-black/55" />
        <div className="absolute inset-x-0 bottom-0 p-5 sm:p-7">
          <p className="mb-2 text-sm font-semibold text-white">{categoryLabel(booking.event.category)}</p>
          <h1 className="max-w-2xl text-2xl font-extrabold leading-tight text-white sm:text-3xl">
            {booking.event.name}
          </h1>
        </div>
      </header>

      <div className="grid md:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="space-y-6 p-5 sm:p-7">
          <dl className="grid gap-x-6 gap-y-5 text-sm sm:grid-cols-2">
            <div className="min-w-0">
              <dt className="text-mute">Venue</dt>
              <dd className="mt-1 break-words font-semibold">{booking.event.venue}</dd>
            </div>
            <div className="min-w-0">
              <dt className="text-mute">Date and time</dt>
              <dd className="mt-1 font-semibold">{formatDateTime(booking.event.starts_at)}</dd>
            </div>
            <div>
              <dt className="text-mute">Event starts</dt>
              <dd className="mt-1 font-semibold text-gray-700">{formatStartsIn(booking.event.starts_at)}</dd>
            </div>
            <div>
              <dt className="text-mute">Tickets</dt>
              <dd className="mt-1 font-semibold">{booking.tickets}</dd>
            </div>
            <div>
              <dt className="text-mute">Total paid</dt>
              <dd className="mt-1 font-semibold">
                {formatPrice(booking.total_price)}
                <span className="ml-1 text-mute">({booking.tickets} x {formatPrice(booking.unit_price)})</span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="relative flex flex-col justify-between gap-5 border-t-2 border-dashed border-gray-200 bg-gray-50 p-5 sm:p-7 md:border-l-2 md:border-t-0">
          <span className="absolute -top-3 left-1/2 h-6 w-6 -translate-x-1/2 rounded-full bg-white md:hidden" aria-hidden="true" />
          <span className="absolute -left-3 top-1/2 hidden h-6 w-6 -translate-y-1/2 rounded-full bg-white md:block" aria-hidden="true" />
          <div>
            <p className="text-sm text-mute">Booking reference</p>
            <p className="mt-2 break-all font-mono text-2xl font-extrabold tracking-wide text-ink sm:text-3xl">
              {booking.reference}
            </p>
          </div>
          <span
            className={`w-fit rounded-full px-3 py-1 text-xs font-semibold ${
              cancelled
                ? "border border-gray-200 bg-gray-100 text-gray-700"
                : "border border-green-200 bg-green-50 text-green-700"
            }`}
          >
            {cancelled ? "Cancelled" : "Confirmed"}
          </span>
          <div className="flex items-center gap-3">
            <QRCodeCanvas
              ref={qrCanvasRef}
              value={verificationUrl}
              size={112}
              level="M"
              marginSize={4}
              title="Scan to verify ticket"
              className="rounded-lg bg-white p-2"
            />
            <p className="max-w-28 text-xs leading-relaxed text-mute">Scan to check this ticket’s validity.</p>
          </div>
        </div>
      </div>
    </article>
  );
}

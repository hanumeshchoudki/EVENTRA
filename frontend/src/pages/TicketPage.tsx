import { ArrowLeft, Download } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { assetUrl, getErrorMessage } from "../api/client";
import { bookingsApi } from "../api/services";
import { BookingTimeline } from "../components/BookingTimeline";
import { AddToCalendarButton } from "../components/AddToCalendarButton";
import { EmptyState, ErrorState, Spinner } from "../components/StateViews";
import { Ticket } from "../components/Ticket";
import { eventFallbackImage } from "../utils/categoryImages";
import { createTicketSvg } from "../utils/ticketSvg";
import type { Booking } from "../types";

async function loadPhotoDataUri(src: string): Promise<string> {
  const response = await fetch(src);
  if (!response.ok) throw new Error(`The ticket photo could not be loaded (HTTP ${response.status}).`);

  const photo = await response.blob();
  if (!photo.type.startsWith("image/")) throw new Error("The ticket photo is not a valid image.");

  const bytes = new Uint8Array(await photo.arrayBuffer());
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return `data:${photo.type};base64,${btoa(binary)}`;
}

export default function TicketPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState<Booking | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const qrCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    bookingsApi
      .mine()
      .then((list) => setBooking(list.find((b) => b.id === Number(id)) ?? null))
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  async function downloadTicket() {
    if (!booking) return;

    setDownloading(true);
    setDownloadError(null);
    try {
      const photoUrl = assetUrl(booking.event.image_url) ?? eventFallbackImage(booking.event.code, booking.event.category);
      const photo = await loadPhotoDataUri(photoUrl);
      const qr = qrCanvasRef.current;
      if (!qr) throw new Error("The ticket verification QR code is unavailable.");
      const svg = createTicketSvg(booking, photo, qr.toDataURL("image/png"));
      const file = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      const objectUrl = URL.createObjectURL(file);
      const link = document.createElement("a");
      const safeReference = booking.reference.replace(/[^a-zA-Z0-9_-]/g, "_");
      link.href = objectUrl;
      link.download = `EVENTRA-${safeReference}.svg`;
      link.style.display = "none";
      try {
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : "The ticket download failed.");
    } finally {
      setDownloading(false);
    }
  }

  if (error) return <ErrorState message={error} />;
  if (booking === undefined) return <Spinner label="Loading your ticket" />;
  if (booking === null)
    return <EmptyState title="Ticket not found" message="We couldn't find this booking in your account."
                       action={<Link to="/bookings" className="btn-primary">Go to my bookings</Link>} />;

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-gray-50 px-4 py-10 sm:px-6 print:min-h-0 print:bg-white print:p-0">
      <div className="mx-auto max-w-3xl space-y-8">
        <Link to="/bookings" className="inline-flex items-center gap-2 text-sm text-gray-600 hover:text-black print:hidden">
          <ArrowLeft size={16} aria-hidden /> My bookings
        </Link>
        <Ticket booking={booking} qrCanvasRef={qrCanvasRef} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between print:hidden">
          <p className="text-sm text-gray-600">Download a copy to keep on your device.</p>
          <AddToCalendarButton event={booking.event} />
          <button type="button" className="btn-primary" onClick={() => void downloadTicket()} disabled={downloading}>
            <Download size={17} aria-hidden />
            {downloading ? "Preparing download..." : "Download ticket"}
          </button>
        </div>
        {downloadError && (
          <p role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 print:hidden">
            {downloadError}
          </p>
        )}
        <section className="card p-6 print:hidden">
          <h2 className="mb-4 text-lg font-bold">Booking history</h2>
          <BookingTimeline booking={booking} />
        </section>
      </div>
    </div>
  );
}

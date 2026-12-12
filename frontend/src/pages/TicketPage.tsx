import { ArrowLeft, Printer } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { bookingsApi } from "../api/services";
import { BookingTimeline } from "../components/BookingTimeline";
import { EmptyState, ErrorState, Spinner } from "../components/StateViews";
import { Ticket } from "../components/Ticket";
import type { Booking } from "../types";

export default function TicketPage() {
  const { id } = useParams();
  const [booking, setBooking] = useState<Booking | null | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    bookingsApi
      .mine()
      .then((list) => setBooking(list.find((b) => b.id === Number(id)) ?? null))
      .catch((err) => setError(getErrorMessage(err)));
  }, [id]);

  if (error) return <ErrorState message={error} />;
  if (booking === undefined) return <Spinner label="Loading your ticket" />;
  if (booking === null)
    return <EmptyState title="Ticket not found" message="We couldn't find this booking in your account."
                       action={<Link to="/bookings" className="btn-primary">Go to my bookings</Link>} />;

  return (
    <div className="mx-auto max-w-3xl space-y-8 px-4 py-10 sm:px-6">
      <Link to="/bookings" className="inline-flex items-center gap-2 text-sm text-mute hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> My bookings
      </Link>
      <Ticket booking={booking} />
      <section className="card p-6">
        <h2 className="mb-4 text-lg font-bold">Booking history</h2>
        <BookingTimeline booking={booking} />
      </section>
      <button type="button" className="btn-ghost" onClick={() => window.print()}>
        <Printer size={16} aria-hidden /> Print ticket
      </button>
    </div>
  );
}

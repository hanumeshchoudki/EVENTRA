import { ShieldCheck, ShieldX } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { bookingsApi, type TicketVerification as VerificationResult } from "../api/services";
import { formatDateTime } from "../utils/format";

export default function TicketVerification() {
  const { token } = useParams();
  const [result, setResult] = useState<VerificationResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!token) {
      setError("This verification link is incomplete.");
      return;
    }
    bookingsApi
      .verify(token)
      .then(setResult)
      .catch(() => setError("We couldn't reach the verification service. Try again when you have a connection."));
  }, [token]);

  return (
    <div className="mx-auto max-w-xl px-4 py-16 sm:px-6">
      {error ? (
        <section className="card space-y-4 p-6" aria-live="polite">
          <ShieldX className="text-red-700" size={36} aria-hidden />
          <h1 className="text-2xl font-bold">Verification unavailable</h1>
          <p className="text-mute">{error}</p>
        </section>
      ) : !result ? (
        <section className="card p-6" role="status">Checking ticket validity…</section>
      ) : (
        <section className={`card space-y-5 p-6 ${result.valid ? "border-green-200" : "border-red-200"}`} aria-live="polite">
          {result.valid ? (
            <ShieldCheck className="text-green-700" size={36} aria-hidden />
          ) : (
            <ShieldX className="text-red-700" size={36} aria-hidden />
          )}
          <div>
            <h1 className="text-2xl font-bold">{result.valid ? "Ticket verified" : "Ticket not valid"}</h1>
            <p className="mt-2 text-mute">
              {result.valid
                ? "This ticket matches a confirmed EVENTRA booking."
                : result.status === "cancelled"
                  ? "This booking was cancelled and is not valid for entry."
                  : "This code does not match an active EVENTRA booking."}
            </p>
          </div>
          {result.event_name && (
            <dl className="grid gap-4 border-t border-gray-200 pt-4 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-mute">Event</dt>
                <dd className="mt-1 font-semibold">{result.event_name}</dd>
              </div>
              {result.event_starts_at && (
                <div>
                  <dt className="text-mute">Date and time</dt>
                  <dd className="mt-1 font-semibold">{formatDateTime(result.event_starts_at)}</dd>
                </div>
              )}
              {result.tickets !== null && (
                <div>
                  <dt className="text-mute">Tickets</dt>
                  <dd className="mt-1 font-semibold">{result.tickets}</dd>
                </div>
              )}
              <div>
                <dt className="text-mute">Booking status</dt>
                <dd className="mt-1 font-semibold capitalize">{result.status}</dd>
              </div>
            </dl>
          )}
        </section>
      )}
      <Link to="/" className="btn-ghost mt-6 inline-flex">Return to EVENTRA</Link>
    </div>
  );
}

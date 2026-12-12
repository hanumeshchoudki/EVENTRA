import { Link } from "react-router-dom";
import { Scale, ShieldCheck, Undo2 } from "lucide-react";
import { useAuth } from "../context/AuthContext";

const POINTS = [
  { Icon: ShieldCheck, title: "Never oversold", text: "Seats are reserved in one atomic database step, so two people can't take the same last seat." },
  { Icon: Scale, title: "The price you see is the price you pay", text: "Your price is locked when you book. Later price changes never touch your booking." },
  { Icon: Undo2, title: "Cancel until it starts", text: "Plans change. Cancel any time before the event begins and the seats go straight back on sale." },
];

export default function Landing() {
  const { user } = useAuth();
  return (
    <>
      <section className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-[1.1fr_0.9fr] lg:py-24">
        <div>
          <p className="mb-4 text-sm font-medium text-violet-300">Discover. Book. Experience.</p>
          <h1 className="text-5xl font-extrabold leading-[1.05] sm:text-6xl">Find the night worth leaving home for.</h1>
          <p className="mt-6 max-w-lg text-lg text-mute">
            Browse concerts, conferences, matches and plays. Pick your seats count, book in seconds, and keep your
            digital ticket in one place.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            {user ? (
              <Link to="/events" className="btn-primary px-6 py-3 text-base">Browse events</Link>
            ) : (
              <>
                <Link to="/register" className="btn-primary px-6 py-3 text-base">Create free account</Link>
                <Link to="/login" className="btn-ghost px-6 py-3 text-base">Log in</Link>
              </>
            )}
          </div>
        </div>

        {/* Illustration of a ticket: sample text only, no real data or statistics. */}
        <div className="mx-auto w-full max-w-md" aria-hidden>
          <div className="ticket-settle overflow-hidden rounded-3xl border border-navy-600 bg-navy-800 shadow-glow">
            <div className="bg-gradient-to-br from-violet-600 via-indigo-700 to-navy-800 p-6">
              <p className="text-sm text-violet-100">Sample ticket</p>
              <p className="mt-10 font-display text-3xl font-extrabold">Your next favourite night</p>
            </div>
            <div className="relative flex items-center justify-between border-t-2 border-dashed border-navy-600 p-6">
              <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-navy-950" />
              <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-navy-950" />
              <div>
                <p className="text-xs text-mute">Reference</p>
                <p className="font-display text-lg font-bold tracking-wider">EVT-XXXXXXXX</p>
              </div>
              <div className="flex h-10 items-end gap-[3px]">
                {[18, 32, 22, 38, 16, 30, 24, 36, 20, 28, 34, 18].map((h, i) => (
                  <span key={i} className="w-[3px] rounded-sm bg-violet-300" style={{ height: h }} />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <h2 className="mb-8 text-2xl font-bold sm:text-3xl">Built so booking just works</h2>
        <div className="grid gap-5 md:grid-cols-3">
          {POINTS.map(({ Icon, title, text }) => (
            <div key={title} className="card p-6">
              <Icon className="mb-4 text-violet-300" size={26} aria-hidden />
              <h3 className="mb-2 text-lg font-bold">{title}</h3>
              <p className="text-sm leading-relaxed text-mute">{text}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}

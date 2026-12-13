import { ArrowRight, CalendarDays, Search, TicketCheck } from "lucide-react";
import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import type { Category } from "../types";
import { CATEGORY_IMAGES } from "../utils/categoryImages";

const CATEGORY_TILES: { category: Category; label: string }[] = [
  { category: "concert", label: "Concerts" },
  { category: "conference", label: "Conferences" },
  { category: "sports", label: "Sports" },
  { category: "theatre", label: "Theatre" },
  { category: "comedy", label: "Comedy" },
  { category: "workshop", label: "Workshops" },
];

const STEPS = [
  { Icon: Search, title: "Find", text: "Explore upcoming events by category, name, venue, or date." },
  { Icon: TicketCheck, title: "Book", text: "Choose your ticket count and confirm your booking securely." },
  { Icon: CalendarDays, title: "Enjoy", text: "Find your digital ticket in My Bookings when it is time to go." },
];

export default function Landing() {
  const { user } = useAuth();

  return (
    <>
      <section
        className="relative isolate flex min-h-[520px] items-center overflow-hidden bg-black before:absolute before:inset-0 before:bg-black/55 sm:min-h-[600px] lg:min-h-[660px]"
        style={{
          backgroundImage: "url('/images/landing-hero.webp')",
          backgroundPosition: "center 55%",
          backgroundSize: "cover",
        }}
      >
        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-20 sm:px-6 lg:py-28">
          <div className="max-w-3xl">
            <p className="mb-5 text-sm font-semibold text-white/90">Discover. Book. Experience.</p>
            <h1 className="max-w-3xl text-4xl font-extrabold leading-[1.02] text-white sm:text-6xl lg:text-6xl">
              Make room for a night worth remembering.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/90 sm:text-xl">
              From live music to a night at the theatre, find the events you want to be part of.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              {user ? (
                <>
                  <Link to="/events" className="btn border border-white bg-white px-6 py-3 text-base text-black hover:bg-gray-100">
                    Browse events <ArrowRight size={18} aria-hidden />
                  </Link>
                  <Link to="/bookings" className="btn border border-white bg-transparent px-6 py-3 text-base text-white hover:bg-white/10 focus-visible:ring-white focus-visible:ring-offset-black">
                    My bookings
                  </Link>
                </>
              ) : (
                <>
                  <Link to="/register" className="btn border border-white bg-white px-6 py-3 text-base text-black hover:bg-gray-100">
                    Create an account <ArrowRight size={18} aria-hidden />
                  </Link>
                  <Link to="/login" className="btn border border-white bg-transparent px-6 py-3 text-base text-white hover:bg-white/10 focus-visible:ring-white focus-visible:ring-offset-black">
                    Log in
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20" aria-labelledby="categories-heading">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-sm font-medium text-gray-700">Find your kind of night</p>
            <h2 id="categories-heading" className="text-3xl font-bold sm:text-4xl">Browse by category</h2>
          </div>
          <Link to="/events" className="inline-flex items-center gap-2 rounded-lg py-2 text-sm font-semibold text-gray-700 hover:text-gray-700">
            See all events <ArrowRight size={16} aria-hidden />
          </Link>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-6">
          {CATEGORY_TILES.map(({ category, label }) => (
            <Link
              key={category}
              to="/events"
              aria-label={`Browse ${label.toLowerCase()} events`}
              className="group relative isolate aspect-video overflow-hidden rounded-2xl bg-gray-200 ring-1 ring-gray-200 transition-transform duration-200 hover:-translate-y-1 focus-visible:outline-none"
            >
              <img
                src={CATEGORY_IMAGES[category].src}
                alt=""
                width="1200"
                height="800"
                loading="lazy"
                onError={(event) => { event.currentTarget.style.display = "none"; }}
                className="absolute inset-0 h-full w-full object-cover"
              />
              <span aria-hidden="true" className="absolute inset-0 bg-black/60" />
              <span className="absolute inset-x-3 bottom-3 font-display text-lg font-bold text-white sm:inset-x-4 sm:bottom-4 sm:text-xl">
                {label}
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section className="border-y border-gray-200 bg-gray-50" aria-labelledby="how-heading">
        <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-20">
          <p className="mb-2 text-sm font-medium text-gray-700">A simple way to make plans</p>
          <h2 id="how-heading" className="text-3xl font-bold sm:text-4xl">How it works</h2>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {STEPS.map(({ Icon, title, text }, index) => (
              <article key={title} className="rounded-2xl border border-gray-200 bg-white p-6 sm:p-7">
                <div className="mb-5 flex h-11 w-11 items-center justify-center rounded-xl bg-gray-100 text-gray-700">
                  <Icon size={22} aria-hidden />
                </div>
                <p className="mb-2 text-sm font-semibold text-gray-600">Step {index + 1}</p>
                <h3 className="mb-2 text-xl font-bold">{title}</h3>
                <p className="max-w-sm text-sm leading-relaxed text-gray-700">{text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer className="bg-black text-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1fr_auto_auto] md:gap-16">
          <div>
            <Link to="/" className="font-display font-bold text-white">EVENTRA</Link>
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-gray-300">Find something worth looking forward to.</p>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold">Explore</h2>
            <Link to="/events" className="rounded py-1 text-sm text-gray-300 hover:text-white focus-visible:ring-white focus-visible:ring-offset-black">Events</Link>
          </div>
          <div>
            <h2 className="mb-3 text-sm font-semibold">Your account</h2>
            <Link to="/login" className="rounded py-1 text-sm text-gray-300 hover:text-white focus-visible:ring-white focus-visible:ring-offset-black">Log in</Link>
          </div>
        </div>
      </footer>
    </>
  );
}

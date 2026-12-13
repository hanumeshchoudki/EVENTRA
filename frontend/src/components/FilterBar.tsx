import {
  Drama,
  Laugh,
  LayoutGrid,
  Music,
  Presentation,
  Search,
  Trophy,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { CATEGORIES, type Category, type SearchFilters } from "../types";
import { categoryLabel } from "../utils/format";

export const EMPTY_FILTERS: SearchFilters = { name: "", venue: "", category: "", from: "", to: "", minPrice: "", maxPrice: "" };

const CATEGORY_ICONS: Record<Category, LucideIcon> = {
  concert: Music,
  conference: Presentation,
  sports: Trophy,
  theatre: Drama,
  comedy: Laugh,
  workshop: Wrench,
};

interface Props {
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
}

export function EventSearchBar({ filters, onChange }: Props) {
  const set = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => onChange({ ...filters, [key]: value });

  return (
    <form role="search" aria-label="Search events" className="card space-y-3 p-3 sm:p-4" onSubmit={(e) => e.preventDefault()}>
      <div className="relative">
        <label htmlFor="f-name" className="sr-only">Event name</label>
        <Search className="pointer-events-none absolute left-3.5 top-3 text-mute" size={16} aria-hidden />
        <input
          id="f-name"
          className="input pl-10"
          placeholder="Search events by name"
          value={filters.name}
          onChange={(e) => set("name", e.target.value)}
        />
      </div>

      <div className="-mx-1 overflow-x-auto px-1 pb-1">
        <div className="flex min-w-max gap-2" role="group" aria-label="Category">
          <button
            type="button"
            aria-pressed={filters.category === ""}
            onClick={() => set("category", "")}
            className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
              filters.category === ""
                ? "border-black bg-black text-white"
                : "border-gray-200 bg-white text-gray-700 hover:border-black hover:bg-gray-50"
            }`}
          >
            <LayoutGrid size={15} aria-hidden />
            All
          </button>
          {CATEGORIES.map((category) => {
            const Icon = CATEGORY_ICONS[category];
            const selected = filters.category === category;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={selected}
                onClick={() => set("category", category)}
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                  selected
                    ? "border-black bg-black text-white"
                    : "border-gray-200 bg-white text-gray-700 hover:border-black hover:bg-gray-50"
                }`}
              >
                <Icon size={15} aria-hidden />
                {categoryLabel(category)}
              </button>
            );
          })}
        </div>
      </div>
    </form>
  );
}

export function FilterBar({ filters, onChange }: Props) {
  const set = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => onChange({ ...filters, [key]: value });
  const active = Object.values(filters).some((value) => value !== "");

  return (
    <section className="card space-y-4 p-4 sm:p-5" aria-label="Additional event filters">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
        <div className="col-span-2 md:col-span-1">
          <label htmlFor="f-venue" className="label">Venue</label>
          <input
            id="f-venue"
            className="input"
            placeholder="Search by venue"
            value={filters.venue}
            onChange={(e) => set("venue", e.target.value)}
          />
        </div>
        <div>
          <label htmlFor="f-from" className="label">From date</label>
          <input id="f-from" type="date" className="input" value={filters.from} max={filters.to || undefined}
                 onChange={(e) => set("from", e.target.value)} />
        </div>
        <div>
          <label htmlFor="f-to" className="label">To date</label>
          <input id="f-to" type="date" className="input" value={filters.to} min={filters.from || undefined}
                 onChange={(e) => set("to", e.target.value)} />
        </div>
        <div>
          <label htmlFor="f-min" className="label">Min price (INR)</label>
          <input id="f-min" type="number" min={0} inputMode="decimal" className="input" value={filters.minPrice}
                 onChange={(e) => set("minPrice", e.target.value)} />
        </div>
        <div>
          <label htmlFor="f-max" className="label">Max price (INR)</label>
          <input id="f-max" type="number" min={0} inputMode="decimal" className="input" value={filters.maxPrice}
                 onChange={(e) => set("maxPrice", e.target.value)} />
        </div>
        <div className="col-span-2 flex items-end md:col-span-3 lg:col-span-1">
          <button type="button" className="btn-ghost w-full" disabled={!active} onClick={() => onChange(EMPTY_FILTERS)}>
            Clear filters
          </button>
        </div>
      </div>
    </section>
  );
}

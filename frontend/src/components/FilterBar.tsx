import { Search } from "lucide-react";
import { CATEGORIES, type Category, type SearchFilters } from "../types";
import { categoryLabel } from "../utils/format";

export const EMPTY_FILTERS: SearchFilters = { name: "", venue: "", category: "", from: "", to: "", minPrice: "", maxPrice: "" };

interface Props {
  filters: SearchFilters;
  onChange: (filters: SearchFilters) => void;
}

export function FilterBar({ filters, onChange }: Props) {
  const set = <K extends keyof SearchFilters>(key: K, value: SearchFilters[K]) => onChange({ ...filters, [key]: value });
  const active = Object.values(filters).some((v) => v !== "");

  return (
    <form role="search" aria-label="Search events" className="card space-y-4 p-4 sm:p-5" onSubmit={(e) => e.preventDefault()}>
      <div className="grid gap-3 md:grid-cols-2">
        <div className="relative">
          <label htmlFor="f-name" className="sr-only">
            Event name
          </label>
          <Search className="pointer-events-none absolute left-3.5 top-3 text-mute" size={16} aria-hidden />
          <input id="f-name" className="input pl-10" placeholder="Search by event name" value={filters.name}
                 onChange={(e) => set("name", e.target.value)} />
        </div>
        <div>
          <label htmlFor="f-venue" className="sr-only">
            Venue
          </label>
          <input id="f-venue" className="input" placeholder="Search by venue" value={filters.venue}
                 onChange={(e) => set("venue", e.target.value)} />
        </div>
      </div>

      <div className="flex flex-wrap gap-2" role="group" aria-label="Category">
        <button type="button" aria-pressed={filters.category === ""} onClick={() => set("category", "")}
                className={`rounded-full border px-3.5 py-1.5 text-sm ${filters.category === "" ? "border-violet-400 bg-violet-500/20 text-violet-200" : "border-navy-600 text-mute hover:text-ink"}`}>
          All
        </button>
        {CATEGORIES.map((c: Category) => (
          <button key={c} type="button" aria-pressed={filters.category === c} onClick={() => set("category", c)}
                  className={`rounded-full border px-3.5 py-1.5 text-sm ${filters.category === c ? "border-violet-400 bg-violet-500/20 text-violet-200" : "border-navy-600 text-mute hover:text-ink"}`}>
            {categoryLabel(c)}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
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
        <div className="col-span-2 flex items-end lg:col-span-1">
          <button type="button" className="btn-ghost w-full" disabled={!active} onClick={() => onChange(EMPTY_FILTERS)}>
            Clear filters
          </button>
        </div>
      </div>
    </form>
  );
}

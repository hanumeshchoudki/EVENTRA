import { ArrowLeft } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { getErrorMessage } from "../api/client";
import { eventsApi } from "../api/services";
import { ErrorState, Spinner } from "../components/StateViews";
import { useToast } from "../context/ToastContext";
import { CATEGORIES, type Category, type EventInput } from "../types";
import { categoryLabel, toLocalInputValue } from "../utils/format";

interface FormState {
  code: string;
  name: string;
  venue: string;
  category: Category;
  startsAt: string;
  price: string;
  seats: string;
  description: string;
}

const BLANK: FormState = { code: "", name: "", venue: "", category: "concert", startsAt: "", price: "", seats: "", description: "" };

/** Returns a message per invalid field (empty object = valid). The server validates again. */
export function validateEventForm(f: FormState, now = new Date()): Partial<Record<keyof FormState, string>> {
  const errors: Partial<Record<keyof FormState, string>> = {};
  if (!f.code.trim()) errors.code = "Enter an event code.";
  else if (!/^[A-Za-z0-9_-]+$/.test(f.code.trim())) errors.code = "Use letters, numbers, - and _ only.";
  if (!f.name.trim()) errors.name = "Enter a name.";
  if (!f.venue.trim()) errors.venue = "Enter a venue.";
  if (!f.startsAt) errors.startsAt = "Choose a date and time.";
  else if (new Date(f.startsAt) <= now) errors.startsAt = "Choose a time in the future.";
  if (f.price === "" || Number(f.price) < 0 || Number.isNaN(Number(f.price))) errors.price = "Enter a price of 0 or more.";
  if (f.seats === "" || !Number.isInteger(Number(f.seats)) || Number(f.seats) < 0) errors.seats = "Enter a whole number of 0 or more.";
  return errors;
}

export default function EventForm() {
  const { id } = useParams();
  const editing = id !== undefined;
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState<FormState>(BLANK);
  const [loading, setLoading] = useState(editing);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!editing) return;
    eventsApi
      .get(Number(id))
      .then((e) =>
        setForm({
          code: e.code, name: e.name, venue: e.venue, category: e.category, startsAt: toLocalInputValue(e.starts_at),
          price: String(e.price), seats: String(e.seats_available), description: e.description,
        }),
      )
      .catch((err) => setLoadError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [editing, id]);

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }));

  async function submit(e: FormEvent) {
    e.preventDefault();
    const found = validateEventForm(form);
    setErrors(found);
    if (Object.keys(found).length) return;

    const payload: EventInput = {
      code: form.code.trim(), name: form.name.trim(), venue: form.venue.trim(), category: form.category,
      description: form.description.trim(), starts_at: new Date(form.startsAt).toISOString(),
      price: Number(form.price), seats_available: Number(form.seats),
    };
    setBusy(true);
    setServerError(null);
    try {
      if (editing) await eventsApi.update(Number(id), payload);
      else await eventsApi.create(payload);
      toast("success", editing ? "Event updated" : "Event created");
      navigate("/admin");
    } catch (err) {
      setServerError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <Spinner label="Loading event" />;
  if (loadError) return <ErrorState message={loadError} />;

  const field = (key: keyof FormState) => ({
    "aria-invalid": !!errors[key],
    "aria-describedby": errors[key] ? `${key}-error` : undefined,
  });
  const err = (key: keyof FormState) =>
    errors[key] ? <p id={`${key}-error`} className="mt-1.5 text-xs text-red-300">{errors[key]}</p> : null;

  return (
    <div className="mx-auto max-w-2xl px-4 py-10 sm:px-6">
      <Link to="/admin" className="mb-6 inline-flex items-center gap-2 text-sm text-mute hover:text-ink">
        <ArrowLeft size={16} aria-hidden /> Dashboard
      </Link>
      <h1 className="mb-8 text-3xl font-extrabold">{editing ? "Edit event" : "Create event"}</h1>

      <form onSubmit={submit} noValidate className="card grid gap-5 p-6 sm:grid-cols-2">
        <div>
          <label htmlFor="code" className="label">Event code</label>
          <input id="code" className="input" value={form.code} onChange={(e) => set("code", e.target.value)} {...field("code")} />
          {err("code")}
        </div>
        <div>
          <label htmlFor="category" className="label">Category</label>
          <select id="category" className="input" value={form.category} onChange={(e) => set("category", e.target.value as Category)}>
            {CATEGORIES.map((c) => <option key={c} value={c}>{categoryLabel(c)}</option>)}
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="name" className="label">Name</label>
          <input id="name" className="input" value={form.name} onChange={(e) => set("name", e.target.value)} {...field("name")} />
          {err("name")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="venue" className="label">Venue</label>
          <input id="venue" className="input" value={form.venue} onChange={(e) => set("venue", e.target.value)} {...field("venue")} />
          {err("venue")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="startsAt" className="label">Date and time (your local time)</label>
          <input id="startsAt" type="datetime-local" className="input" value={form.startsAt} onChange={(e) => set("startsAt", e.target.value)} {...field("startsAt")} />
          {err("startsAt")}
        </div>
        <div>
          <label htmlFor="price" className="label">Ticket price (INR)</label>
          <input id="price" type="number" min={0} step="0.01" className="input" value={form.price} onChange={(e) => set("price", e.target.value)} {...field("price")} />
          {err("price")}
        </div>
        <div>
          <label htmlFor="seats" className="label">Seats available</label>
          <input id="seats" type="number" min={0} step={1} className="input" value={form.seats} onChange={(e) => set("seats", e.target.value)} {...field("seats")} />
          {err("seats")}
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="description" className="label">Description (optional)</label>
          <textarea id="description" rows={4} maxLength={2000} className="input" value={form.description} onChange={(e) => set("description", e.target.value)} />
        </div>

        {serverError && (
          <p role="alert" className="rounded-lg border border-red-400/40 bg-red-500/10 px-3 py-2 text-sm text-red-200 sm:col-span-2">{serverError}</p>
        )}
        <div className="flex justify-end gap-3 sm:col-span-2">
          <Link to="/admin" className="btn-ghost">Cancel</Link>
          <button type="submit" className="btn-primary" disabled={busy}>{busy ? "Saving..." : editing ? "Save changes" : "Create event"}</button>
        </div>
      </form>
    </div>
  );
}

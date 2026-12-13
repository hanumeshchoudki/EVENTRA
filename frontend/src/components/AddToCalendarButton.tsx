import { CalendarPlus } from "lucide-react";
import { useState } from "react";
import type { CalendarEvent } from "../utils/ics";
import { createIcs } from "../utils/ics";

export function AddToCalendarButton({ event }: { event: CalendarEvent }) {
  const [error, setError] = useState<string | null>(null);

  function downloadCalendarFile() {
    setError(null);
    try {
      const file = new Blob([createIcs(event)], { type: "text/calendar;charset=utf-8" });
      const objectUrl = URL.createObjectURL(file);
      const safeName = event.name.replace(/[^a-zA-Z0-9_-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60) || "event";
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `EVENTRA-${safeName}.ics`;
      link.style.display = "none";
      try {
        document.body.appendChild(link);
        link.click();
      } finally {
        link.remove();
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The calendar file could not be created.");
    }
  }

  return (
    <div>
      <button type="button" className="btn-ghost w-full" onClick={downloadCalendarFile}>
        <CalendarPlus size={16} aria-hidden /> Add to calendar
      </button>
      {error && <p role="alert" className="mt-2 text-sm text-red-200">{error}</p>}
    </div>
  );
}

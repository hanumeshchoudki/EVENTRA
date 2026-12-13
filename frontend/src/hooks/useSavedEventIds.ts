import { useCallback, useEffect, useState } from "react";
import { getSavedEventIds, SAVED_EVENTS_CHANGED_EVENT, toggleSavedEvent } from "../utils/saved";

export function useSavedEventIds() {
  const [savedEventIds, setSavedEventIds] = useState<number[]>([]);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(() => {
    try {
      setSavedEventIds(getSavedEventIds());
      setError(null);
    } catch {
      setError("Saved events could not be read from this browser.");
    }
  }, []);

  useEffect(() => {
    refresh();
    window.addEventListener(SAVED_EVENTS_CHANGED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(SAVED_EVENTS_CHANGED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, [refresh]);

  const toggle = useCallback((eventId: number): boolean | null => {
    try {
      const saved = toggleSavedEvent(eventId);
      setError(null);
      return saved;
    } catch {
      setError("Saved events could not be updated in this browser.");
      return null;
    }
  }, []);

  return { savedEventIds, error, toggle };
}

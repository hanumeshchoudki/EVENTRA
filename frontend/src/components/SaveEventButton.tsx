import { Heart } from "lucide-react";

interface Props {
  eventId: number;
  eventName: string;
  isSaved: boolean;
  onToggle: () => void;
  className?: string;
  showLabel?: boolean;
}

export function SaveEventButton({
  eventId,
  eventName,
  isSaved,
  onToggle,
  className = "",
  showLabel = false,
}: Props) {
  return (
    <button
      type="button"
      className={`btn-ghost ${showLabel ? "w-full" : "p-2"} ${className}`}
      aria-label={`${isSaved ? "Remove" : "Save"} ${eventName} ${isSaved ? "from" : "to"} saved events`}
      aria-pressed={isSaved}
      onClick={onToggle}
      data-event-id={eventId}
    >
      <Heart size={16} aria-hidden fill={isSaved ? "currentColor" : "none"} />
      {showLabel && (isSaved ? "Saved" : "Save event")}
    </button>
  );
}

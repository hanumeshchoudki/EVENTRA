interface Props {
  available: number;
  sold: number;
}

/** Shows real seat data: the filled part is tickets sold, the rest is still open. */
export function SeatMeter({ available, sold }: Props) {
  const total = available + sold;
  const pct = total === 0 ? 0 : Math.min(100, Math.round((sold / total) * 100));
  const tone = available === 0 ? "bg-red-400" : available <= 10 ? "bg-amber-400" : "bg-violet-400";
  const label = available === 0 ? "Sold out" : `${available} seat${available === 1 ? "" : "s"} left`;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className={available === 0 ? "font-semibold text-red-300" : available <= 10 ? "font-semibold text-amber-300" : "text-mute"}>
          {label}
        </span>
        {sold > 0 && <span className="text-mute">{sold} booked</span>}
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-navy-700"
        role="img"
        aria-label={`${label}, ${sold} tickets booked`}
      >
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

interface Props {
  available: number;
  sold: number;
}

/** Shows real seat data: the filled part is tickets sold, the rest is still open. */
export function SeatMeter({ available, sold }: Props) {
  const total = available + sold;
  const pct = total === 0 ? 0 : Math.min(100, Math.round((sold / total) * 100));
  const tone = "bg-black";
  const label = available === 0 ? "Sold out" : `${available} seat${available === 1 ? "" : "s"} left`;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className={available === 0 ? "font-semibold text-red-700" : available <= 10 ? "font-semibold text-amber-700" : "text-gray-700"}>
          {label}
        </span>
        {sold > 0 && <span className="text-gray-600">{sold} booked</span>}
      </div>
      <div
        className="h-1.5 overflow-hidden rounded-full bg-gray-200"
        role="img"
        aria-label={`${label}, ${sold} tickets booked`}
      >
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

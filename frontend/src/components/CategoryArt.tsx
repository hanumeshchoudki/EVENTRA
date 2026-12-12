import { Drama, Laugh, Music, Presentation, Trophy, Wrench, type LucideIcon } from "lucide-react";
import type { Category } from "../types";

const ART: Record<Category, { gradient: string; Icon: LucideIcon }> = {
  concert: { gradient: "from-violet-600 via-indigo-700 to-navy-800", Icon: Music },
  conference: { gradient: "from-sky-600 via-indigo-700 to-navy-800", Icon: Presentation },
  sports: { gradient: "from-emerald-600 via-teal-700 to-navy-800", Icon: Trophy },
  theatre: { gradient: "from-rose-600 via-purple-700 to-navy-800", Icon: Drama },
  comedy: { gradient: "from-amber-500 via-orange-700 to-navy-800", Icon: Laugh },
  workshop: { gradient: "from-cyan-600 via-blue-700 to-navy-800", Icon: Wrench },
};

export function CategoryArt({ category, className = "h-36" }: { category: Category; className?: string }) {
  const { gradient, Icon } = ART[category];
  return (
    <div className={`relative overflow-hidden bg-gradient-to-br ${gradient} ${className}`} aria-hidden>
      <Icon className="absolute -bottom-4 -right-3 text-white/20" size={120} strokeWidth={1.25} />
    </div>
  );
}

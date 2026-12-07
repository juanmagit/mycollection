"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp, ArrowUpRight } from "lucide-react";

export interface RankedBarRow {
  key: string;
  label: string;
  count: number;
  percentage: number;
  watchedCount?: number;
  avgRating?: number;
  href?: string;
  leading?: React.ReactNode;
}

interface RankedBarListProps {
  title: string;
  subtitle?: string;
  icon: React.ReactNode;
  items: RankedBarRow[];
  accentBarClass?: string;
  accentTextClass?: string;
  initialLimit?: number;
  expandedLimit?: number;
  emptyMessage?: string;
}

export default function RankedBarList({
  title,
  subtitle,
  icon,
  items,
  accentBarClass = "from-sky-500 to-indigo-500",
  accentTextClass = "text-sky-400",
  initialLimit = 8,
  expandedLimit = 20,
  emptyMessage = "Sin datos suficientes.",
}: RankedBarListProps) {
  const [expanded, setExpanded] = useState(false);

  const maxCount = items.length > 0 ? items[0].count : 1;
  const visibleLimit = expanded ? expandedLimit : initialLimit;
  const visibleItems = items.slice(0, visibleLimit);
  const canToggle = items.length > initialLimit;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col shadow-xl">
      <div className="flex items-start justify-between gap-2 mb-4">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-center shrink-0">
            {icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white leading-tight truncate">
              {title}
            </h3>
            {subtitle && (
              <p className="text-[11px] text-slate-500 truncate">{subtitle}</p>
            )}
          </div>
        </div>
        <span className="text-[11px] font-mono text-slate-500 bg-slate-950 border border-slate-800 px-2 py-0.5 rounded-full shrink-0">
          {items.length}
        </span>
      </div>

      {visibleItems.length === 0 ? (
        <p className="text-xs text-slate-500 italic py-6 text-center">
          {emptyMessage}
        </p>
      ) : (
        <div className="space-y-2.5 flex-1">
          {visibleItems.map((item, idx) => {
            const barWidth = Math.max(4, Math.round((item.count / maxCount) * 100));

            const innerContent = (
              <div className="group rounded-xl p-2 -mx-2 hover:bg-slate-800/50 transition-colors">
                <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-[10px] font-mono text-slate-600 w-4 text-right shrink-0">
                      {idx + 1}
                    </span>
                    {item.leading && (
                      <span className="shrink-0 flex items-center">
                        {item.leading}
                      </span>
                    )}
                    <span className="font-semibold text-slate-200 group-hover:text-white truncate transition-colors">
                      {item.label}
                    </span>
                    {item.href && (
                      <ArrowUpRight
                        size={12}
                        className="text-slate-600 opacity-0 group-hover:opacity-100 group-hover:text-sky-400 transition-all shrink-0"
                      />
                    )}
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {typeof item.avgRating === "number" && (
                      <span
                        className="text-[10px] font-semibold text-amber-400/90 bg-amber-500/10 border border-amber-500/20 px-1.5 py-0.5 rounded-md"
                        title="Nota media en TMDB"
                      >
                        ★ {item.avgRating.toFixed(1)}
                      </span>
                    )}
                    <span className={`font-bold font-mono text-xs ${accentTextClass}`}>
                      {item.count}
                    </span>
                    <span className="text-[10px] text-slate-500 font-mono w-8 text-right">
                      {item.percentage}%
                    </span>
                  </div>
                </div>

                <div className="pl-6">
                  <div className="w-full h-1.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800/70">
                    <div
                      className={`h-full rounded-full bg-gradient-to-r ${accentBarClass} transition-all duration-500`}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              </div>
            );

            if (item.href) {
              return (
                <Link
                  key={item.key}
                  href={item.href}
                  className="block focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-xl"
                  title={`Filtrar catálogo por ${item.label}`}
                >
                  {innerContent}
                </Link>
              );
            }

            return <div key={item.key}>{innerContent}</div>;
          })}
        </div>
      )}

      {canToggle && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="mt-4 pt-3 border-t border-slate-800/80 text-xs font-semibold text-slate-400 hover:text-sky-400 flex items-center justify-center gap-1 transition-colors"
        >
          {expanded ? (
            <>
              <span>Ver menos</span>
              <ChevronUp size={14} />
            </>
          ) : (
            <>
              <span>
                Ver más ({Math.min(expandedLimit, items.length)} de {items.length})
              </span>
              <ChevronDown size={14} />
            </>
          )}
        </button>
      )}
    </div>
  );
}

"use client";
import Link from "next/link";
import { ArrowUpRight, Film } from "lucide-react";
import { TMDB_IMAGE_BASE } from "../../config";

interface RecordCardProps {
  label: string;
  value: string;
  title: string;
  subtitle?: string;
  posterPath?: string | null;
  icon: React.ReactNode;
  accentClass?: string;
  href: string;
}

export default function RecordCard({
  label,
  value,
  title,
  subtitle,
  posterPath,
  icon,
  accentClass = "text-sky-400 bg-sky-500/10 border-sky-500/25",
  href,
}: RecordCardProps) {
  return (
    <Link
      href={href}
      className="group bg-slate-900 border border-slate-800 hover:border-sky-500/50 rounded-2xl p-3.5 flex items-center gap-3.5 transition-all duration-200 hover:bg-slate-900/80 shadow-lg hover:shadow-sky-950/30"
    >
      {/* Thumbnail or Icon Box */}
      <div className="w-12 h-[72px] rounded-lg overflow-hidden bg-slate-950 border border-slate-800 shrink-0 flex items-center justify-center relative">
        {posterPath ? (
          <img
            src={`${TMDB_IMAGE_BASE}w185${posterPath}`}
            alt={title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />
        ) : (
          <div className="text-slate-600 flex items-center justify-center">
            {icon || <Film size={20} />}
          </div>
        )}
      </div>

      {/* Text Content */}
      <div className="min-w-0 flex-1 flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-bold uppercase tracking-widest text-slate-500 truncate">
            {label}
          </span>
          <ArrowUpRight
            size={13}
            className="text-slate-600 group-hover:text-sky-400 shrink-0 transition-colors"
          />
        </div>

        <p className="text-sm font-bold text-white group-hover:text-sky-300 truncate transition-colors leading-tight">
          {title}
        </p>

        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          <span
            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${accentClass}`}
          >
            {value}
          </span>
          {subtitle && (
            <span className="text-[11px] text-slate-400 truncate">
              {subtitle}
            </span>
          )}
        </div>
      </div>
    </Link>
  );
}

"use client";
import { useEffect, useState } from "react";
import { Film } from "lucide-react";
import { POSTER_SIZE, TMDB_IMAGE_BASE } from "../config";

interface MoviePosterProps {
  posterPath?: string | null;
  title: string;
  size?: string;
  className?: string;
  showTitleOnFallback?: boolean;
}

export default function MoviePoster({
  posterPath,
  title,
  size = POSTER_SIZE,
  className = "w-full h-full object-cover",
  showTitleOnFallback = true,
}: MoviePosterProps) {
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setHasError(false);
  }, [posterPath]);

  if (!posterPath || hasError) {
    return (
      <div
        role="img"
        aria-label={title || "Sin póster"}
        className="w-full h-full bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 flex flex-col items-center justify-center p-3 text-center select-none"
      >
        <div className="w-10 h-10 rounded-full bg-slate-800/80 border border-slate-700/70 flex items-center justify-center text-slate-500 mb-2 shrink-0">
          <Film size={20} />
        </div>
        {showTitleOnFallback && title ? (
          <span className="text-[11px] font-semibold text-slate-300 leading-tight line-clamp-3">
            {title}
          </span>
        ) : (
          <span className="text-[10px] font-medium text-slate-500">
            Sin póster
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={`${TMDB_IMAGE_BASE}${size}${posterPath}`}
      alt={title}
      loading="lazy"
      decoding="async"
      onError={() => setHasError(true)}
      className={className}
    />
  );
}

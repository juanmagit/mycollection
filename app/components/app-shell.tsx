"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";
import { useCollection } from "../context/collection-context";
import LoadingSkeleton from "../features/skeleton";

const HEADER_SHADOW_SCROLL_THRESHOLD = 8;
const SHOW_SCROLL_TOP_THRESHOLD = 240;

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isReady, lastCatalogHref } = useCollection();
  const [hasHeaderShadow, setHasHeaderShadow] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);

  const isConfigRoute = pathname === "/config" || pathname.startsWith("/config/");
  const isStatsRoute = pathname === "/stats" || pathname.startsWith("/stats/");
  const isSagasRoute = pathname === "/sagas" || pathname.startsWith("/sagas/");
  const isCatalogRoute = !isConfigRoute && !isStatsRoute && !isSagasRoute;

  useEffect(() => {
    const handleScroll = () => {
      const scrollY = window.scrollY;
      setHasHeaderShadow(scrollY > HEADER_SHADOW_SCROLL_THRESHOLD);
      setShowScrollTop(scrollY > SHOW_SCROLL_TOP_THRESHOLD);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", handleScroll);
    };
  }, []);

  const handleScrollToTop = () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  if (!isReady) {
    return <LoadingSkeleton />;
  }

  return (
    <div style={{ fontFamily: "sans-serif" }}>
      <header
        className={`sticky top-0 z-30 bg-slate-950/85 backdrop-blur-md border-b border-slate-800/80 transition-shadow duration-200 ${
          hasHeaderShadow ? "shadow-lg shadow-black/40" : ""
        }`}
      >
        <div className="px-5 pt-3 flex items-center justify-between gap-3">
          <nav className="flex gap-2 sm:gap-4 overflow-x-auto whitespace-nowrap">
            <Link
              href={!isCatalogRoute ? lastCatalogHref : "/"}
              scroll={isCatalogRoute}
              className={`pb-2.5 px-3 sm:px-4 font-medium transition-all ${
                isCatalogRoute
                  ? "border-b-2 border-sky-500 text-sky-500"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              📺 Mi Colección
            </Link>
            <Link
              href="/sagas"
              className={`pb-2.5 px-3 sm:px-4 font-medium transition-all ${
                isSagasRoute
                  ? "border-b-2 border-sky-500 text-sky-500"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              🎞️ Sagas
            </Link>
            <Link
              href="/stats"
              className={`pb-2.5 px-3 sm:px-4 font-medium transition-all ${
                isStatsRoute
                  ? "border-b-2 border-sky-500 text-sky-500"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              📊 Estadísticas
            </Link>
            <Link
              href="/config"
              className={`pb-2.5 px-3 sm:px-4 font-medium transition-all ${
                isConfigRoute
                  ? "border-b-2 border-sky-500 text-sky-500"
                  : "text-slate-500 hover:text-slate-300"
              }`}
            >
              ⚙️ Configuración
            </Link>
          </nav>

          {showScrollTop && (
            <button
              type="button"
              onClick={handleScrollToTop}
              className="mb-2 shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-sky-400 text-xs font-semibold transition-all active:scale-95"
              title="Volver arriba"
              aria-label="Volver arriba"
            >
              <ArrowUp size={14} />
              <span className="hidden sm:inline">Subir</span>
            </button>
          )}
        </div>
      </header>

      <main className="p-5 pt-6">{children}</main>
    </div>
  );
}

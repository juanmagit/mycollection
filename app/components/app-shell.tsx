"use client";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, Search, X } from "lucide-react";
import { useCollection } from "../context/collection-context";
import LoadingSkeleton from "../features/skeleton";
import QuickSearch from "./quick-search";
import {
  OfflineBanner,
  PwaInstallButton,
  PwaServiceWorkerRegistration,
} from "./pwa-manager";

const HEADER_SHADOW_SCROLL_THRESHOLD = 8;
const SHOW_SCROLL_TOP_THRESHOLD = 240;

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isReady, lastCatalogHref } = useCollection();
  const [hasHeaderShadow, setHasHeaderShadow] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);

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
        <div className="px-5 pt-3 flex flex-wrap lg:flex-nowrap items-center justify-between gap-x-4 gap-y-1">
          <nav className="flex gap-2 sm:gap-4 overflow-x-auto whitespace-nowrap order-1 min-w-0 flex-1 lg:flex-none">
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

          {/* Single QuickSearch instance: inline on desktop, expandable below nav on mobile */}
          <div
            className={`${
              mobileSearchOpen ? "block" : "hidden"
            } lg:block w-full lg:w-64 xl:w-72 order-3 lg:order-2 pb-2.5 lg:pb-2 lg:ml-auto`}
          >
            <Suspense fallback={null}>
              <QuickSearch
                mobileExpanded={mobileSearchOpen}
                onMobileExpandedChange={setMobileSearchOpen}
              />
            </Suspense>
          </div>

          <div className="flex items-center gap-2 shrink-0 order-2 lg:order-3 mb-2">
            <PwaInstallButton />

            <button
              type="button"
              onClick={() => setMobileSearchOpen((prev) => !prev)}
              className={`lg:hidden inline-flex items-center justify-center p-1.5 rounded-lg border text-xs transition-all active:scale-95 ${
                mobileSearchOpen
                  ? "bg-sky-600 border-sky-500 text-white"
                  : "bg-slate-900 hover:bg-slate-800 border-slate-700/80 text-slate-300 hover:text-sky-400"
              }`}
              title={mobileSearchOpen ? "Cerrar buscador" : "Buscar película"}
              aria-label={mobileSearchOpen ? "Cerrar buscador" : "Buscar película"}
            >
              {mobileSearchOpen ? <X size={15} /> : <Search size={15} />}
            </button>

            {showScrollTop && (
              <button
                type="button"
                onClick={handleScrollToTop}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700/80 text-slate-300 hover:text-sky-400 text-xs font-semibold transition-all active:scale-95"
                title="Volver arriba"
                aria-label="Volver arriba"
              >
                <ArrowUp size={14} />
                <span className="hidden sm:inline">Subir</span>
              </button>
            )}
          </div>
        </div>
        <PwaServiceWorkerRegistration />
        <OfflineBanner />
      </header>

      <main className="p-5 pt-6">{children}</main>
    </div>
  );
}

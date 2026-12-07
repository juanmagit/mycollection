"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCollection } from "../context/collection-context";
import LoadingSkeleton from "../features/skeleton";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isReady, lastCatalogHref } = useCollection();

  const isConfigRoute = pathname === "/config" || pathname.startsWith("/config/");
  const isStatsRoute = pathname === "/stats" || pathname.startsWith("/stats/");
  const isSagasRoute = pathname === "/sagas" || pathname.startsWith("/sagas/");
  const isCatalogRoute = !isConfigRoute && !isStatsRoute && !isSagasRoute;

  if (!isReady) {
    return <LoadingSkeleton />;
  }

  return (
    <main style={{ padding: "20px", fontFamily: "sans-serif" }}>
      <nav className="flex gap-2 sm:gap-4 border-b border-slate-800 mb-8 overflow-x-auto whitespace-nowrap">
        <Link
          href={!isCatalogRoute ? lastCatalogHref : "/"}
          scroll={isCatalogRoute}
          className={`pb-2 px-3 sm:px-4 font-medium transition-all ${
            isCatalogRoute
              ? "border-b-2 border-sky-500 text-sky-500"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          📺 Mi Colección
        </Link>
        <Link
          href="/sagas"
          className={`pb-2 px-3 sm:px-4 font-medium transition-all ${
            isSagasRoute
              ? "border-b-2 border-sky-500 text-sky-500"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          🎞️ Sagas
        </Link>
        <Link
          href="/stats"
          className={`pb-2 px-3 sm:px-4 font-medium transition-all ${
            isStatsRoute
              ? "border-b-2 border-sky-500 text-sky-500"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          📊 Estadísticas
        </Link>
        <Link
          href="/config"
          className={`pb-2 px-3 sm:px-4 font-medium transition-all ${
            isConfigRoute
              ? "border-b-2 border-sky-500 text-sky-500"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          ⚙️ Configuración
        </Link>
      </nav>

      {children}
    </main>
  );
}

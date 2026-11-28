"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCollection } from "../context/collection-context";
import LoadingSkeleton from "../features/skeleton";

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isReady, lastCatalogHref } = useCollection();

  const isConfigRoute = pathname === "/config" || pathname.startsWith("/config/");
  const isCatalogRoute = !isConfigRoute;

  if (!isReady) {
    return <LoadingSkeleton />;
  }

  return (
    <main style={{ padding: "20px", fontFamily: "sans-serif" }}>
      <nav className="flex gap-4 border-b border-slate-800 mb-8">
        <Link
          href={isConfigRoute ? lastCatalogHref : "/"}
          scroll={!isConfigRoute}
          className={`pb-2 px-4 font-medium transition-all ${
            isCatalogRoute
              ? "border-b-2 border-sky-500 text-sky-500"
              : "text-slate-500 hover:text-slate-300"
          }`}
        >
          📺 Mi Colección
        </Link>
        <Link
          href="/config"
          className={`pb-2 px-4 font-medium transition-all ${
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

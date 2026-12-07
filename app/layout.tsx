import type { Metadata, Viewport } from "next";
import "./globals.css";
import { CollectionProvider } from "./context/collection-context";
import AppShell from "./components/app-shell";

export const metadata: Metadata = {
  title: "MyCollection",
  description:
    "Catálogo personal de películas en Blu-ray y 4K UHD con ubicación física, sagas y estadísticas.",
  manifest: "/mycollection/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/mycollection/icons/icon.svg", type: "image/svg+xml" },
      {
        url: "/mycollection/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        url: "/mycollection/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
    apple: [
      {
        url: "/mycollection/icons/apple-touch-icon.png",
        sizes: "180x180",
        type: "image/png",
      },
    ],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "MyCollection",
  },
};

export const viewport: Viewport = {
  themeColor: "#020617",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es">
      <body>
        <CollectionProvider>
          <AppShell>{children}</AppShell>
        </CollectionProvider>
      </body>
    </html>
  );
}

import "./globals.css";
import { CollectionProvider } from "./context/collection-context";
import AppShell from "./components/app-shell";

export const metadata = {
  title: 'MyCollection',
  description: 'MyCollection',
}

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <CollectionProvider>
          <AppShell>{children}</AppShell>
        </CollectionProvider>
      </body>
    </html>
  )
}

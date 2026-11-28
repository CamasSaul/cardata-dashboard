import type { Metadata } from "next";
import "./globals.css";
import Nav from "@/components/Nav";

export const metadata: Metadata = {
  title: "CardataScraper · Dashboard de análisis",
  description:
    "Dashboard de análisis conectado a Neon (PostgreSQL). Construido con Tremor.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="antialiased">
      <body className="min-h-screen bg-tremor-background-muted">
        <Nav />
        <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">{children}</main>
        <footer className="mx-auto max-w-7xl px-4 py-6 text-xs text-tremor-content-subtle sm:px-6">
          CardataScraper · Datos en Neon · UI con Tremor · Next.js
        </footer>
      </body>
    </html>
  );
}

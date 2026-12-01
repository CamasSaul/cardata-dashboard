"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Title } from "@/components/ui";
import { RiDatabase2Line } from "@remixicon/react";

const links = [
  { href: "/", label: "Resumen" },
  { href: "/analysis", label: "Análisis" },
  { href: "/cars", label: "Autos" },
  { href: "/explorer", label: "Explorador" },
  { href: "/quality", label: "Calidad de datos" },
];

export default function Nav() {
  const pathname = usePathname();
  return (
    <header className="border-b border-tremor-border bg-white">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2">
          <RiDatabase2Line className="h-6 w-6 text-tremor-brand" />
          <Title className="text-tremor-content-strong">CardataScraper</Title>
          <span className="hidden text-sm text-tremor-content-subtle sm:inline">
            · Análisis Dashboard
          </span>
        </Link>
        <nav className="flex items-center gap-1">
          {links.map((l) => {
            const active =
              l.href === "/"
                ? pathname === "/"
                : pathname.startsWith(l.href);
            return (
              <Link
                key={l.href}
                href={l.href}
                className={`rounded-tremor-small px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? "bg-tremor-brand-faint text-tremor-brand-emphasis"
                    : "text-tremor-content hover:bg-tremor-background-muted hover:text-tremor-content-strong"
                }`}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}

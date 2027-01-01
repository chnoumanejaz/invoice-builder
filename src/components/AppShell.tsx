"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, LayoutDashboard, Package, Settings, Users } from "lucide-react";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/invoices", label: "Invoices", icon: FileText },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/items", label: "Saved items", icon: Package },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isActive = (href: string) =>
    href === "/" ? pathname === "/" : pathname.startsWith(href);

  return (
    <div className="md:flex">
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface md:sticky md:top-0 md:h-dvh md:w-52 md:shrink-0 md:border-r md:border-t-0 md:px-3 md:py-6"
      >
        <p className="mb-6 hidden px-3 text-lg font-extrabold md:block">Invoice Builder</p>
        <ul className="flex md:flex-col md:gap-1">
          {NAV.map(({ href, label, icon: Icon }) => (
            <li key={href} className="flex-1">
              <Link
                href={href}
                aria-current={isActive(href) ? "page" : undefined}
                className="flex flex-col items-center gap-1 px-1 py-2 text-xs text-muted hover:text-ink aria-[current=page]:text-primary md:flex-row md:gap-3 md:rounded-md md:px-3 md:text-sm md:hover:bg-canvas md:aria-[current=page]:bg-band md:aria-[current=page]:text-ink"
              >
                <Icon className="size-5 shrink-0 md:size-4" aria-hidden />
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <main className="min-w-0 flex-1 px-4 pb-24 pt-6 md:px-8 md:pb-12 md:pt-8">{children}</main>
    </div>
  );
}

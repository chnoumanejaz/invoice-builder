"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FileText, House, Lock, Package, Plus, Settings, Users } from "lucide-react";
import { lock } from "@/lib/vault";
import { useInvoiceActions } from "./invoice/useInvoiceActions";
import { Logo } from "./Logo";
import { ThemeCycleButton, ThemeSwitch } from "./ThemeSwitch";
import { Button, IconButton, cx } from "./ui/controls";
import { toast } from "./ui/toast";

const NAV = [
  { href: "/", label: "Dashboard", icon: House },
  { href: "/invoices", label: "Invoices", icon: FileText },
  { href: "/clients", label: "Clients", icon: Users },
  { href: "/items", label: "Saved items", icon: Package },
];
const SETTINGS = { href: "/settings", label: "Settings", icon: Settings };

async function lockNow() {
  if (!(await lock())) {
    toast("Not locked: your latest changes could not be saved yet.", { tone: "error" });
  }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { create } = useInvoiceActions();
  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));
  // The editor has its own bar with the actions needed there.
  const isEditor = pathname.startsWith("/invoices/edit");

  return (
    <div className="lg:flex">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface p-4 lg:flex">
        <div className="mb-6 flex items-center gap-3 px-1 pt-1">
          <Logo />
          <span className="font-semibold tracking-tight">Invoice Builder</span>
        </div>
        <Button onClick={create} className="mb-5 w-full">
          <Plus className="size-4" aria-hidden />
          New invoice
        </Button>
        <nav aria-label="Main">
          <ul className="grid gap-1">
            {[...NAV, SETTINGS].map(({ href, label, icon: Icon }) => (
              <li key={href}>
                <Link
                  href={href}
                  aria-current={isActive(href) ? "page" : undefined}
                  className={cx(
                    "flex h-10 items-center gap-3 rounded-xl px-3 text-sm transition-colors",
                    isActive(href)
                      ? "bg-sunken font-medium text-ink"
                      : "text-muted hover:bg-sunken/60 hover:text-ink",
                  )}
                >
                  <Icon className="size-[1.125rem]" aria-hidden />
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <div className="mt-auto grid gap-2">
          <ThemeSwitch />
          <Button variant="ghost" onClick={lockNow} className="w-full">
            <Lock className="size-4" aria-hidden />
            Lock
          </Button>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 flex items-center gap-2.5 border-b border-line bg-canvas/85 px-4 pb-2 pt-[max(0.5rem,env(safe-area-inset-top))] backdrop-blur-lg lg:hidden">
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5">
            <Logo className="size-8 shrink-0" />
            <span className="truncate text-sm font-semibold tracking-tight">Invoice Builder</span>
          </Link>
          <ThemeCycleButton />
          <Link
            href="/settings"
            aria-label="Settings"
            aria-current={isActive("/settings") ? "page" : undefined}
            className="flex size-10 items-center justify-center rounded-xl text-muted hover:bg-sunken aria-[current=page]:bg-sunken aria-[current=page]:text-ink"
          >
            <Settings className="size-5" aria-hidden />
          </Link>
          <IconButton label="Lock" onClick={lockNow}>
            <Lock className="size-5" aria-hidden />
          </IconButton>
        </header>

        <main
          key={pathname}
          className="animate-rise px-4 pb-32 pt-5 sm:px-6 lg:px-10 lg:pb-16 lg:pt-9"
        >
          {children}
        </main>
      </div>

      {!isEditor && (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg lg:hidden"
        >
          <ul className="mx-auto grid max-w-lg grid-cols-5 items-center">
            {NAV.slice(0, 2).map((item) => (
              <TabLink key={item.href} {...item} isActive={isActive(item.href)} />
            ))}
            <li className="flex justify-center">
              <button
                type="button"
                aria-label="New invoice"
                onClick={create}
                className="flex size-12 items-center justify-center rounded-2xl bg-primary text-on-primary transition-transform active:scale-95"
              >
                <Plus className="size-6" aria-hidden />
              </button>
            </li>
            {NAV.slice(2).map((item) => (
              <TabLink key={item.href} {...item} isActive={isActive(item.href)} />
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}

function TabLink({
  href,
  label,
  icon: Icon,
  isActive,
}: (typeof NAV)[number] & { isActive: boolean }) {
  return (
    <li>
      <Link
        href={href}
        aria-current={isActive ? "page" : undefined}
        className={cx(
          "flex h-16 flex-col items-center justify-center gap-1 text-[0.6875rem]",
          isActive ? "font-medium text-ink" : "text-muted",
        )}
      >
        <span
          className={cx(
            "flex h-7 w-12 items-center justify-center rounded-full transition-colors",
            isActive && "bg-lime text-on-lime",
          )}
        >
          <Icon className="size-5" aria-hidden />
        </span>
        {label}
      </Link>
    </li>
  );
}

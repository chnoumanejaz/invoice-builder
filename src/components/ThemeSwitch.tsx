"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { setTheme, useTheme, type Theme } from "@/lib/theme";
import { IconButton, cx } from "./ui/controls";

const OPTIONS = [
  { theme: "light", label: "Light theme", icon: Sun },
  { theme: "system", label: "Match device theme", icon: Monitor },
  { theme: "dark", label: "Dark theme", icon: Moon },
] as const;

export function ThemeSwitch() {
  const current = useTheme();
  return (
    <div role="group" aria-label="Theme" className="grid grid-cols-3 rounded-xl bg-sunken p-1">
      {OPTIONS.map(({ theme, label, icon: Icon }) => (
        <button
          key={theme}
          type="button"
          title={label}
          aria-label={label}
          aria-pressed={current === theme}
          onClick={() => setTheme(theme)}
          className={cx(
            "flex h-8 items-center justify-center rounded-lg transition-colors",
            current === theme ? "bg-surface text-ink shadow-card" : "text-muted hover:text-ink",
          )}
        >
          <Icon className="size-4" aria-hidden />
        </button>
      ))}
    </div>
  );
}

/** One button for small screens: steps through the three choices. */
export function ThemeCycleButton() {
  const current = useTheme();
  const index = OPTIONS.findIndex((option) => option.theme === current);
  const { label, icon: Icon } = OPTIONS[index];
  const next: Theme = OPTIONS[(index + 1) % OPTIONS.length].theme;
  return (
    <IconButton label={`${label}. Change theme`} onClick={() => setTheme(next)}>
      <Icon className="size-5" aria-hidden />
    </IconButton>
  );
}

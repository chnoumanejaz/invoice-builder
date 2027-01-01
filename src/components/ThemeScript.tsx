"use client";

import { THEME_SCRIPT } from "@/lib/theme";

/** Executes only from the static HTML; React must not re-run it. */
export function ThemeScript() {
  return (
    <script
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
    />
  );
}

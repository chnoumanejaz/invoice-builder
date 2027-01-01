import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AppShell } from "@/components/AppShell";
import { ThemeScript } from "@/components/ThemeScript";
import { VaultGate } from "@/components/VaultGate";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";

const onest = localFont({
  src: "../fonts/onest-latin-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-ui",
});
const onestExtended = localFont({
  src: "../fonts/onest-latin-ext-wght-normal.woff2",
  weight: "100 900",
  variable: "--font-ui-ext",
  preload: false,
  adjustFontFallback: false,
});
// The invoice itself is set in Lato, on screen as in the PDF.
const lato = localFont({
  src: [
    { path: "../fonts/lato-normal.woff2", weight: "400" },
    { path: "../fonts/lato-heavy.woff2", weight: "800" },
  ],
  variable: "--font-lato",
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "Invoice Builder", template: "%s | Invoice Builder" },
  description: "Create, save and download invoices. Everything stays in your browser.",
};

export const viewport: Viewport = {
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f6f3" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0f0c" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${onest.variable} ${onestExtended.variable} ${lato.variable}`}
      // The theme script sets data-theme before React loads.
      suppressHydrationWarning
    >
      <body className="font-sans antialiased">
        <ThemeScript />
        <VaultGate>
          <AppShell>{children}</AppShell>
        </VaultGate>
        <Toaster />
      </body>
    </html>
  );
}

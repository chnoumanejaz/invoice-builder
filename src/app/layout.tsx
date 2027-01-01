import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { AppShell } from "@/components/AppShell";
import { StoreGate } from "@/components/StoreGate";
import { Toaster } from "@/components/ui/toast";
import "./globals.css";

const lato = localFont({
  src: [
    { path: "../fonts/lato-normal.woff2", weight: "400" },
    { path: "../fonts/lato-heavy.woff2", weight: "800" },
  ],
  variable: "--font-lato",
});

export const metadata: Metadata = {
  title: { default: "Invoice Builder", template: "%s | Invoice Builder" },
  description: "Create, save and download invoices. Everything stays in your browser.",
};

export const viewport: Viewport = { themeColor: "#f3f5f6" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={lato.variable}>
      <body className="font-sans antialiased">
        <AppShell>
          <StoreGate>{children}</StoreGate>
        </AppShell>
        <Toaster />
      </body>
    </html>
  );
}

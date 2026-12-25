import type { Metadata } from "next";
import { Suspense } from "react";
import "./globals.css";
import { SiteHeader } from "./site-header";
import { WeatherSlot } from "./weather-slot";

export const metadata: Metadata = {
  title: "Hoshizora Camp Supply",
  description: "Camping gear from a small shop near the Fuji Five Lakes.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" data-weather-mood="clear-day" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-background text-foreground selection:bg-forest-soft selection:text-forest">
        <SiteHeader />
        <Suspense fallback={null}>
          <WeatherSlot />
        </Suspense>
        <div className="relative z-10 flex-1">{children}</div>
        <footer className="relative z-10 mt-12 border-t border-border bg-surface/70">
          <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-5 text-xs text-ink-muted sm:px-8">
            <p className="font-medium text-foreground">Hoshizora Camp Supply</p>
            <p>Fuji Five Lakes, Yamanashi · Test-mode demo store</p>
          </div>
        </footer>
      </body>
    </html>
  );
}

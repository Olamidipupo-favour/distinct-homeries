import type { Metadata } from "next";
import type { Viewport } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";
import { PWARegister } from "@/components/pwa-register";
import { Suspense } from "react";
import { OfflineIndicator } from "@/components/offline-indicator";
import { SyncStatus } from "@/components/sync-status";
import { AppToast } from "@/components/app-toast";
import { DailySummary } from "@/components/daily-summary";

const dmSans = DM_Sans({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Distinct Homeries",
  description: "Fresh Nigerian food on campus, with quick pickup and less waiting.",
  manifest: "/manifest.json",
  icons: {
    icon: "/dh.jpg",
    apple: "/dh.jpg",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${dmSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-body">
        {children}
        <OfflineIndicator />
        <Suspense>
          <SyncStatus />
        </Suspense>
        <AppToast />
        <DailySummary />
        <PWARegister />
      </body>
    </html>
  );
}

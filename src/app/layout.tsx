import type { Metadata } from "next";
import React from "react";
import { Toaster } from "sonner";
import { ReactQueryProvider } from "@/components/providers/ReactQueryProvider";
import "@/styles.css";

export const metadata: Metadata = {
  title: "PrintDesk — 3D Print Operations",
  description:
    "Industrial dashboard for managing 3D print orders, pricing, and Instagram content for a Chennai 3D printing studio.",
  openGraph: {
    title: "PrintDesk — 3D Print Operations",
    description: "Real-time orders, pricing automation, and AI captions for 3D printing studios.",
    type: "website",
  },
  twitter: {
    card: "summary",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <ReactQueryProvider>
          {children}
          <Toaster />
        </ReactQueryProvider>
      </body>
    </html>
  );
}

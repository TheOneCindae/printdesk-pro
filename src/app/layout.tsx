import type { Metadata } from 'next'
import React from 'react'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { createQueryClient } from '@/lib/query-client'
import '@/styles.css'

export const metadata: Metadata = {
  title: 'PrintDesk — 3D Print Operations',
  description:
    'Industrial dashboard for managing 3D print orders, pricing, and Instagram content for a Chennai 3D printing studio.',
  openGraph: {
    title: 'PrintDesk — 3D Print Operations',
    description:
      'Real-time orders, pricing automation, and AI captions for 3D printing studios.',
    type: 'website',
  },
  twitter: {
    card: 'summary',
  },
}

const queryClient = createQueryClient()

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500;600&display=swap"
        />
      </head>
      <body>
        <QueryClientProvider client={queryClient}>
          {children}
          <Toaster />
        </QueryClientProvider>
      </body>
    </html>
  )
}

import type { Metadata } from 'next'
import { Inter, Plus_Jakarta_Sans } from 'next/font/google'
import Script from 'next/script'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import './globals.css'

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-jakarta',
  display: 'swap',
})

export const metadata: Metadata = {
  title: {
    default: 'GeoNaija — Explore Nigeria, Understand Nigeria',
    template: '%s | GeoNaija',
  },
  description:
    'The most comprehensive interactive platform for Nigerian states, resources, governors, and investment opportunities.',
  keywords: [
    'Nigeria',
    'states',
    'resources',
    'minerals',
    'investment',
    'governors',
  ],
  openGraph: {
    type: 'website',
    title: 'GeoNaija — Explore Nigeria, Understand Nigeria',
    description:
      'The most comprehensive interactive platform for Nigerian states, resources, and investment data.',
    siteName: 'GeoNaija',
  },
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jakarta.variable}`}
    >
      <body>
        {children}

        {/* Google Analytics */}
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-S0YBMQGYJW"
          strategy="afterInteractive"
        />

        <Script
          id="google-analytics"
          strategy="afterInteractive"
        >
          {`
            window.dataLayer = window.dataLayer || [];
            function gtag(){window.dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-S0YBMQGYJW');
          `}
        </Script>

        {/* Vercel Web Analytics */}
        <Analytics />

        {/* Vercel Speed Insights */}
        <SpeedInsights />
      </body>
    </html>
  )
}
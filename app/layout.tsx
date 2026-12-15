import type { Metadata, Viewport } from 'next'
import { buildMetadata } from '@/lib/seo'
import { Inter, Plus_Jakarta_Sans } from 'next/font/google'
import { ClerkProvider } from '@clerk/nextjs'
import { GoogleAnalytics } from '@next/third-parties/google'
import { resolveGaId } from '@/lib/analytics'
import ReferralTracker from '@/app/components/ReferralTracker'
import ServiceWorkerRegister from '@/app/components/ServiceWorkerRegister'
import InstallPrompt from '@/app/components/pwa/InstallPrompt'
import { Analytics } from '@vercel/analytics/react'
import { SpeedInsights } from '@vercel/speed-insights/next'
import './globals.css'
import { getBranding } from '@/lib/branding'
import { brandCss } from '@/lib/content'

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

/** Title, description, icons, Open Graph, Twitter card and canonical live in lib/seo.ts; Admin → Branding can still rename the site. */
export async function generateMetadata(): Promise<Metadata> {
  return buildMetadata(await getBranding())
}

export const viewport: Viewport = { themeColor: '#0A5C36' } // GeoNaija green (same value as BRAND.themeColor in lib/seo.ts)

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const branding = await getBranding()
  const css = brandCss(branding?.primaryColor, branding?.secondaryColor)
  const tree = (
    <html
      lang="en"
      className={`${inter.variable} ${jakarta.variable}`}
    >
      <head>{css && <style dangerouslySetInnerHTML={{ __html: css }} />}</head>
      <body>
        {children}

        {/* Google Analytics (previously the inline snippet never loaded gtag.js) */}
        <GoogleAnalytics gaId={resolveGaId(process.env.NEXT_PUBLIC_GA_ID).id} />
        <ReferralTracker />
        <ServiceWorkerRegister />
        <InstallPrompt />

        {/* Vercel Web Analytics */}
        <Analytics />

        {/* Vercel Speed Insights */}
        <SpeedInsights />
      </body>
    </html>
  )
  return process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ? <ClerkProvider>{tree}</ClerkProvider> : tree
}

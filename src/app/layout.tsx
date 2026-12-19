import type { Metadata, Viewport } from 'next'
import { Fraunces, Noto_Sans_Ethiopic, Plus_Jakarta_Sans } from 'next/font/google'
import { SITE_URL } from '@/lib/env'
import { getSettings } from '@/lib/settings'
import { getLocale } from '@/lib/i18n/server'
import './globals.css'

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })
const fraunces = Fraunces({ subsets: ['latin'], variable: '--font-fraunces', display: 'swap', axes: ['opsz', 'SOFT'] })
const ethiopic = Noto_Sans_Ethiopic({ subsets: ['ethiopic'], variable: '--font-ethiopic', display: 'swap', weight: ['400', '600'] })

export async function generateMetadata(): Promise<Metadata> {
  const { site } = await getSettings()
  return {
    metadataBase: new URL(SITE_URL),
    title: { default: `${site.name} — Verified home tutors in Addis Ababa`, template: `%s · ${site.name}` },
    description: `${site.tagline}. Interviewed, ID-checked tutors for KG to Grade 12 and national exam preparation, matched to your child and supported by our office.`,
    openGraph: { type: 'website', siteName: site.name, locale: 'en_ET' },
    robots: { index: true, follow: true },
  }
}

export const viewport: Viewport = {
  themeColor: '#0e5b47',
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  return (
    <html lang={locale} className={`${jakarta.variable} ${fraunces.variable} ${ethiopic.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  )
}

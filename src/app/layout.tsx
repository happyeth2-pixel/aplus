import type { Metadata, Viewport } from 'next'
import { Bricolage_Grotesque, Noto_Sans_Ethiopic, Plus_Jakarta_Sans } from 'next/font/google'
import { SITE_URL } from '@/lib/env'
import { getSettings } from '@/lib/settings'
import { getLocale } from '@/lib/i18n/server'
import { Ambient, Preloader } from '@/components/fx/ambient'
import './globals.css'

const BOOT = `document.documentElement.classList.add('js');try{if(sessionStorage.getItem('aplus-intro'))document.documentElement.classList.add('seen-intro');else sessionStorage.setItem('aplus-intro','1')}catch(e){}`

const jakarta = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-jakarta', display: 'swap' })
const bricolage = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-bricolage', display: 'swap' })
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
  themeColor: '#1e3952',
  width: 'device-width',
  initialScale: 1,
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const locale = await getLocale()
  return (
    <html lang={locale} suppressHydrationWarning className={`${jakarta.variable} ${bricolage.variable} ${ethiopic.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: BOOT }} />
      </head>
      <body className="min-h-dvh">
        <Preloader />
        <Ambient />
        {children}
      </body>
    </html>
  )
}

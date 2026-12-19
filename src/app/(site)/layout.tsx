import { Header } from '@/components/site/header'
import { Footer } from '@/components/site/footer'
import { FloatingContact } from '@/components/site/contact'
import { getSettings } from '@/lib/settings'
import { getCurrentProfile, homeForRole } from '@/lib/auth'
import { formatPhone, telLink, whatsappLink } from '@/lib/phone'
import { getDict } from '@/lib/i18n/server'

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [{ site, home }, profile, { locale, t }] = await Promise.all([getSettings(), getCurrentProfile(), getDict()])
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        {t.common.skip}
      </a>
      <Header
        siteName={site.name}
        phoneHref={telLink(site.phone)}
        phoneLabel={formatPhone(site.phone)}
        whatsappHref={whatsappLink(site.whatsapp || site.phone)}
        dashboardHref={profile ? homeForRole(profile.role) : null}
        announcement={(locale === 'am' ? home.announcement_am : locale === 'om' ? home.announcement_om : '') || home.announcement}
        locale={locale}
        t={{ common: t.common, nav: t.nav, fx: t.fx }}
      />
      <main id="main" className="pb-24 has-[[data-flush-footer]]:pb-0">{children}</main>
      <Footer site={site} t={t.footer} />
      <FloatingContact site={site} t={t.common} />
    </>
  )
}

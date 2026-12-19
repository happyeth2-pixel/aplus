import { Header } from '@/components/site/header'
import { Footer } from '@/components/site/footer'
import { FloatingContact } from '@/components/site/contact'
import { getSettings } from '@/lib/settings'
import { getCurrentProfile, homeForRole } from '@/lib/auth'
import { formatPhone, telLink } from '@/lib/phone'

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [{ site, home }, profile] = await Promise.all([getSettings(), getCurrentProfile()])
  return (
    <>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-white focus:px-4 focus:py-2">
        Skip to content
      </a>
      <Header
        siteName={site.name}
        phoneHref={telLink(site.phone)}
        phoneLabel={formatPhone(site.phone)}
        dashboardHref={profile ? homeForRole(profile.role) : null}
        announcement={home.announcement}
      />
      <main id="main">{children}</main>
      <Footer site={site} />
      <FloatingContact site={site} />
    </>
  )
}

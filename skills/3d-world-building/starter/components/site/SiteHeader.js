import Link from "next/link"
import Mark from "@/components/brand/Mark"
import { navigation, site } from "@/data/site"

// The header every page stands under. The scene's stylesheet (components/journey/journey.css) restyles
// `.site-header .nav-shell` over the world, by night and by day, so keep those two class names.
export default function SiteHeader() {
  return (
    <header className="site-header">
      <div className="nav-shell">
        <Link href="/" className="wordmark">
          <Mark className="wordmark__mark" />
          <span>{site.name}</span>
        </Link>
        <nav className="desktop-nav" aria-label="Primary navigation">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href}>{item.label}</Link>
          ))}
        </nav>
      </div>
    </header>
  )
}

import Link from "next/link"
import { navigation, site } from "@/data/site"

// The footer comes up under the last screen of a page. The scene's stylesheet gives
// `.site-footer` the header's material; keep the class name.
export default function SiteFooter() {
  return (
    <footer className="site-footer site-footer--compact">
      <div className="footer-base">
        <span>{site.name}</span>
        <nav aria-label="Footer navigation">
          {navigation.map((item) => (
            <Link key={item.href} href={item.href}>{item.label}</Link>
          ))}
        </nav>
      </div>
    </footer>
  )
}

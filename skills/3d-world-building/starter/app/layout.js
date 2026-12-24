import ThemePicker from "@/components/site/ThemePicker"
import SiteFooter from "@/components/site/SiteFooter"
import SiteHeader from "@/components/site/SiteHeader"
import { STORE, THEMES, themeStyles } from "@/components/journey/theme"
import { site } from "@/data/site"
import { fonts } from "./fonts"
import "./globals.css"

export const metadata = {
  metadataBase: new URL(site.url),
  title: { default: site.name, template: `%s | ${site.name}` },
  description: site.description,
}

export const viewport = { width: "device-width", initialScale: 1 }

// While more than one theme is on trial, the one asked for (?theme=name, or chosen in the
// picker) is put on <html> before anything is painted. With one theme left, this script, the
// picker and suppressHydrationWarning can all go.
const asked = `try{var t=new URLSearchParams(location.search).get("theme")||sessionStorage.getItem(${JSON.stringify(STORE)});if(${JSON.stringify(Object.keys(THEMES))}.indexOf(t)>-1)document.documentElement.dataset.theme=t}catch(e){}`

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={fonts || undefined} suppressHydrationWarning>
      <head>
        {/* The theme's colours and fonts, as the variables every stylesheet reads. */}
        <style dangerouslySetInnerHTML={{ __html: themeStyles() }} />
        <script dangerouslySetInnerHTML={{ __html: asked }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <SiteHeader />
        {children}
        <SiteFooter />
        <ThemePicker />
      </body>
    </html>
  )
}

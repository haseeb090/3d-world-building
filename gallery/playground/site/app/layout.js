import DemoBar from "@/components/demo/DemoBar"
import { themeStyles } from "@/components/journey/theme"
import { site } from "@/data/site"
import { fonts } from "./fonts"
import "./globals.css"

// The playground's page shell, in place of the product site's own (gallery/build.cjs puts it
// there): the theme's variables and the gallery's bar, no site header, footer or palettes.
export const metadata = {
  metadataBase: new URL(site.url),
  title: site.name,
  description: site.description,
}

export const viewport = { width: "device-width", initialScale: 1 }

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={fonts || undefined}>
      <head>
        <style dangerouslySetInnerHTML={{ __html: themeStyles() }} />
      </head>
      <body>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <DemoBar />
        {children}
      </body>
    </html>
  )
}

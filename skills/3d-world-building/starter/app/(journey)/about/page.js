import AboutRoute from "@/components/journey/routes/AboutRoute"
import { ABOUT_COPY } from "@/components/journey/routes/copy"
import { createPageMetadata } from "@/data/site"

export const metadata = createPageMetadata({ title: ABOUT_COPY.intro.title, path: "/about" })

export default function AboutPage() {
  return <AboutRoute />
}

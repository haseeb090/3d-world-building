import AboutRoute from "@/components/journey/routes/AboutRoute"
import { ABOUT_COPY } from "@/components/journey/routes/copy"
import { createPageMetadata } from "@/data/site"

const { title, line } = ABOUT_COPY.intro

export const metadata = createPageMetadata({ title: title ?? line, path: "/about" })

export default function AboutPage() {
  return <AboutRoute />
}

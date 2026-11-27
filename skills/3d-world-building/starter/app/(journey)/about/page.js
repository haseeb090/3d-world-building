import AboutRoute from "@/components/journey/routes/AboutRoute"
import { createPageMetadata } from "@/data/site"

export const metadata = createPageMetadata({ title: "About", path: "/about" })

export default function AboutPage() {
  return <AboutRoute />
}

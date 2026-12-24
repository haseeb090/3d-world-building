import HomeRoute from "@/components/journey/routes/HomeRoute"
import { createPageMetadata, site } from "@/data/site"

export const metadata = createPageMetadata({ title: site.name, path: "/" })

export default function Home() {
  return <HomeRoute />
}

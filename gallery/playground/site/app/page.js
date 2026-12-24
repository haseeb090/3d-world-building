import Playground from "@/components/playground/Playground"
import { createPageMetadata, site } from "@/data/site"

export const metadata = createPageMetadata({ title: site.name, path: "/" })

export default function Page() {
  return <Playground />
}

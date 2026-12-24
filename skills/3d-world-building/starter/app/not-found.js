import Lost from "@/components/journey/Lost"

// An address that is not there, in the site's own look: routes/LostRoute.js, with the words of LOST_COPY.
export const metadata = { title: "Page not found" }

export default function NotFound() {
  return <Lost />
}

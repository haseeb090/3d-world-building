import Link from "next/link"
import "@/components/playground/playground.css"

export const metadata = { title: "Page not found" }

// The page for an address that is not there: the studio's paper, with nothing standing on it.
export default function NotFound() {
  return (
    <main id="main-content" className="play play-lost">
      <div className="play-room" aria-hidden="true" />
      <h1>Nothing on the stand</h1>
      <p>There is no page at this address. <Link href="/">Back to the playground</Link></p>
    </main>
  )
}

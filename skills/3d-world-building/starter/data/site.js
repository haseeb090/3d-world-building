// Everything the site says about itself, in one place, so that the pages, their metadata, the
// sitemap and anything written for search engines all read the same words. Replace all of it.
export const site = {
  name: "Journey Site",
  description: "A starter for a 3D journey site: a world that keeps running from page to page, and pages that are rides through it.",
  url: "https://example.com",
  // The line under the mark while the scene comes up.
  loader: "Loading",
}

export const navigation = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About" },
]

// The title is what the browser's tab, a search engine and a shared link show. It may be given the way
// the heading is set, in lines (a list, or breaks in it). A page without one does not build.
export function createPageMetadata({ title, description = site.description, path = "/" }) {
  const words = [title].flat().join(" ").replace(/\s+/g, " ").trim()
  if (!words) throw new Error(`The page at ${path} has no title: give createPageMetadata one`)
  return {
    title: path === "/" ? { absolute: words } : words,
    description,
    alternates: { canonical: path },
    openGraph: { title: words, description, url: path, siteName: site.name, type: "website" },
  }
}

// What must never appear in the site's words (asked in the interview): a client's name, a price,
// a claim. Whole words or phrases, any case; `npm test` fails if one is in the copy, a note, a
// chapter, the words set in the world or the lines above. Prefer the phrase to a common word
// ("prices from", not "from"), or the test will stop ordinary sentences.
export const NEVER = []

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

export function createPageMetadata({ title, description = site.description, path = "/" }) {
  return {
    title: path === "/" ? { absolute: title } : title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: site.name, type: "website" },
  }
}

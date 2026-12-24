// Which link clicks a change of page takes over (passage/Passage.js). Only a plain click on a
// link to another page of this site: never one with a modifier key (a new tab or window, a
// download), one that opens elsewhere, a download, a link off the site, or one with a hash
// (a place on a page, which the browser scrolls to itself). Plain JavaScript, so the tests can
// hold it.
//
// `click`: { button, metaKey, ctrlKey, shiftKey, altKey, defaultPrevented }
// `link`:  { href, target, download }: the anchor's own attributes (href as written)
// `here`:  { href, origin, pathname, search }: window.location
// `base`:  the sub-path the site is served under ("/name", next.config.mjs), or "". The router puts it before
//          a path itself, so it is taken off here; a link that leads out of it leads to another site.
// Returns the path to go to, or null where the browser and Next should have the click.
export function takenHref(click, link, here, base = "") {
  if (!link || click.defaultPrevented || click.button !== 0) return null
  if (click.metaKey || click.ctrlKey || click.shiftKey || click.altKey) return null
  if (link.download || (link.target && link.target !== "_self")) return null
  if (!link.href || /^(mailto|tel|javascript):/i.test(link.href)) return null
  let url
  try {
    url = new URL(link.href, here.href)
  } catch {
    return null
  }
  if (url.origin !== here.origin || url.hash || link.href.startsWith("#")) return null
  if (url.pathname === here.pathname && url.search === here.search) return null
  if (base && url.pathname !== base && !url.pathname.startsWith(`${base}/`)) return null
  return (url.pathname.slice(base.length) || "/") + url.search
}

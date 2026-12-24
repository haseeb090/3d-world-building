import Link from "next/link"
import { navigation } from "@/data/site"
import "./demo.css"

import bar from "./gallery.json"

export default function DemoBar() {
  return (
    <nav className="demo-bar" aria-label="Example gallery">
      <a className="demo-bar__home" href={bar.index}><span aria-hidden="true">←</span> <span>All<span className="demo-bar__long"> examples</span></span></a>
      <div className="demo-bar__worlds">
        <a href={`${bar.prefix}/${bar.prev}/`} aria-label={`Previous: ${bar.prevTitle}`}><span aria-hidden="true">‹</span><span className="demo-bar__name">{bar.prevTitle}</span></a>
        <p className="demo-bar__here"><b>{bar.name}</b>{bar.group && <span>{bar.group}</span>}</p>
        <a href={`${bar.prefix}/${bar.next}/`} aria-label={`Next: ${bar.nextTitle}`}><span className="demo-bar__name">{bar.nextTitle}</span><span aria-hidden="true">›</span></a>
      </div>
      <div className="demo-bar__end">
        <div className="demo-bar__site">{navigation.map((item) => <Link key={item.href} href={item.href}>{item.label}</Link>)}</div>
        <a className="demo-bar__skill" href={bar.repo}><span>Get the skill</span><span aria-hidden="true">↗</span></a>
      </div>
    </nav>
  )
}

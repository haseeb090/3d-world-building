// The gallery's front page, written from its cards: build.cjs calls it with everything it built.
//   page({ groups: [{ id, items }], count, faces, opening })
//     groups    the focuses in their order, each with its cards { id, title, sort, caption, alt, stills, shot }
//     faces     { id: { file, weight } }: the typeface of each site's own headings
//     opening   { id: weight }: the sites the opening shows one after another, the headline set in the
//               type of the one on show, at that weight
const fs = require("node:fs")
const path = require("node:path")

// What a site is for, in the order the page shows them, each with the line that says so.
const FOCUS = {
  product: ["Products", "One thing on a stage, built from its real shape and lit like a photograph. It turns, opens and comes apart as you scroll."],
  shop: ["Shops", "Sites to choose and buy in. Pick a finish, a record or a bunch of flowers, and the scene answers."],
  fashion: ["Fashion", "Cloth, cut and stone, close enough to see how they are made."],
  design: ["Design", "Buildings, print, paper and pictures, each a room of its own."],
  software: ["Software", "Things nobody can see, given a place where they can be seen."],
  place: ["Places to go", "Somewhere to arrive: a valley, a temple, a bar at eight in the morning, a street after rain."],
  science: ["Work and wonder", "A works at first light, a reef, a station over the Earth."],
  story: ["Film and photographs", "Footage, photographs and points of light, played by the scroll."],
}
const escape = (text) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;")

// How a group's cards lie on twelve columns: a large one beside two, the next large one on the other
// side, and whatever is left over filling its row.
function laid(count) {
  const out = []
  let left = count
  let right = false
  while (left >= 3) {
    // Three small ones across where that comes out even.
    if (left % 3 === 0 && out.length && out.length % 6 === 3 && left > 3) out.push("", "", "")
    else if (right) out.push("big right", "", "")
    else out.push("big", "", "")
    if (out[out.length - 3]) right = !right
    left -= 3
  }
  if (left === 2) out.push("half", "half")
  if (left === 1) out.push("wide")
  return out
}

function page({ groups, count, faces, opening }) {
  const face = (id) => faces[id] ? ` data-face="'face-${id}'"` : ""
  let first = true
  const card = (item, place) => {
    const eager = first
    first = false
    return `      <li${place ? ` class="${place}"` : ""}>
        <a href="${item.id}/"${item.stills?.length ? ` data-more="${item.stills.join(" ")}"` : ""}>
          <span class="still"><img src="${item.shot}" alt="${escape(item.alt)}" width="1280" height="720"${eager ? "" : ' loading="lazy"'}></span>
          <span class="words"><h3${face(item.id)}>${escape(item.title)}</h3><span class="sort">${escape(item.sort)}</span><p>${escape(item.caption)}</p></span>
        </a>
      </li>`
  }
  const section = ({ id, items }) => {
    const [heading, line] = FOCUS[id] || [id.charAt(0).toUpperCase() + id.slice(1), ""]
    const places = laid(items.length)
    // A large card on the right comes after its two small ones in the row, and first for a reader.
    return `  <section class="group" id="${id}" aria-labelledby="for-${id}">
    <header><h2 id="for-${id}"${face(items[0].id)}>${escape(heading)}</h2>${line ? `<p>${escape(line)}</p>` : ""}</header>
    <ol>
${items.map((item, index) => card(item, places[index])).join("\n")}
    </ol>
  </section>`
  }
  const all = groups.flatMap((group) => group.items)
  const reel = Object.keys(opening).map((id) => all.find((item) => item.id === id && item.clean)).filter(Boolean)
  const rules = Object.entries(faces).map(([id, { file, weight }]) => `  @font-face { font-family: "face-${id}"; src: url("${file}") format("woff2"); font-weight: ${weight || 400}; font-display: swap; }`)
  const template = fs.readFileSync(path.join(__dirname, "index.html"), "utf8")
  const fill = {
    count: String(count),
    faces: rules.join("\n"),
    links: groups.filter((group) => FOCUS[group.id]).map((group) => `<a href="#${group.id}">${escape(FOCUS[group.id][0])}</a>`).join(""),
    reel: reel.map((item, index) => `<img ${index ? "data-src" : "src"}="${item.clean}" alt="" data-id="${item.id}"${face(item.id)} data-weight="${opening[item.id]}" data-title="${escape(item.title)}" data-sort="${escape(item.sort)}"${index ? "" : ' class="on" fetchpriority="high"'}>`).join(""),
    groups: groups.map(section).join("\n"),
  }
  return template.replace(/\{\{(\w+)\}\}/g, (_, key) => fill[key])
}

// The page for an address that is not there (404.html), under the address the gallery is served at, with the
// picture and the type of the last site the opening shows.
function lost({ groups, count, faces, opening, home }) {
  const all = groups.flatMap((group) => group.items)
  const shown = Object.keys(opening).map((id) => all.find((item) => item.id === id && item.clean)).filter(Boolean).pop()
  const face = shown && faces[shown.id]
  const fill = {
    home,
    count: String(count),
    ids: all.map((item) => item.id).join("|"),
    picture: shown ? `<img src="${home}${shown.clean}" alt="">` : "",
    face: face ? `  @font-face { font-family: "own"; src: url("${home}${face.file}") format("woff2"); font-weight: ${face.weight || 400}; font-display: swap; }\n  h1 { --own: "own"; --weight: ${opening[shown.id]}; }` : "",
  }
  return fs.readFileSync(path.join(__dirname, "404.html"), "utf8").replace(/\{\{(\w+)\}\}/g, (_, key) => fill[key])
}

module.exports = { FOCUS, laid, lost, page }

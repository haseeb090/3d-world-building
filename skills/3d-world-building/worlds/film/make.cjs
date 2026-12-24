// The example's films are drawn when the site is made, so that the skill carries none of their
// frames: film/draw.cjs, which goes into the site with the films it draws (film/home.cjs,
// film/about.cjs), cuts the paper as SVG and lights it sheet by sheet. A real film's frames come
// from a render, a video or a baked ride (scripts/film-frames.cjs, scripts/bake-ride.cjs) and
// replace these.
//
// The drawing needs sharp, which comes with Next. Where that is installed above the new folder the
// frames are drawn now; otherwise at the end of the site's own `npm install`.
const { execFileSync } = require("child_process")
const fs = require("fs")
const path = require("path")

module.exports = ({ target }) => {
  const draw = path.join(target, "film", "draw.cjs")
  try {
    require.resolve("sharp", { paths: [path.dirname(draw)] })
  } catch {
    const file = path.join(target, "package.json")
    const site = JSON.parse(fs.readFileSync(file, "utf8"))
    site.scripts.postinstall = "node film/draw.cjs"
    fs.writeFileSync(file, JSON.stringify(site, null, 2) + "\n")
    return
  }
  execFileSync(process.execPath, [draw], { stdio: ["ignore", "inherit", "inherit"] })
}

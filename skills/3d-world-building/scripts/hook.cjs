// Throwaway: exposes the renderer's state, and lets the scene's clock be pinned, while the site is
// measured. Every line it adds ends in "// MEASURE"; `node hook.cjs off` takes them all out.
const fs = require("fs")
const file = require("./site.cjs").stage
const raw = fs.readFileSync(file, "utf8")
const eol = raw.includes("\r\n") ? "\r\n" : "\n"
let lines = raw.split(eol).filter((line) => !line.includes("// MEASURE"))
if (process.argv[2] !== "off") {
  const add = (before, line) => {
    const at = lines.findIndex((entry) => entry.includes(before))
    if (at < 0) throw new Error("missing: " + before)
    lines.splice(at, 0, line)
  }
  add("const ride = stepRide(delta", "    window.__three = state // MEASURE")
  add("state.advance(clock)", "      if (window.__freeze != null) clock = window.__freeze // MEASURE")
  add("if (watch.cut > 0 && --watch.cut === 0) showStage(stage)", "    window.__pace = watch // MEASURE")
}
fs.writeFileSync(file, lines.join(eol))
console.log(fs.readFileSync(file, "utf8").includes("// MEASURE") ? "hook on" : "hook off")

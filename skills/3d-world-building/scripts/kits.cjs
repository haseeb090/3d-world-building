// Kits: what a site takes on for one kind of experience. The starter is a world and its rides.
// A kit adds one more kind to it (a product on a stage, a film played by the scroll, parts that
// move, a captured place) as files of its own, so a site carries only the kinds it uses.
//
//   kits/<name>/kit.json     what it is and how it joins the site (below)
//   kits/<name>/files/       copied into the site as they lie: components/journey/..., public/..., app/...
//   kits/<name>/setup.cjs    optional: module.exports = ({ target, options, skill }) => {}, run once the files are in
//
// kit.json:
//   { "is": "one line saying what it adds",
//     "scene": ["world/Products"],       modules under components/journey whose default export is drawn
//                                        inside the scene, given { world, setting, look, fogDensity, lite }
//     "backdrop": ["film/FilmStage"],    drawn behind the page with the scene, given { mode, journey }
//     "over": ["passage/Passage"],       drawn over the page, given { mode, journey }: over the
//                                        copy, and under the header and the palette picker
//     "css": ["film/film.css"],          its style sheets, which only components/journey/kits.js asks
//                                        for (no file of the kit does), ahead of the engine's own
//     "needs": { "package": "^1.0.0" },  dependencies the site's package.json takes on
//     "options": ["label"],              the --options its setup.cjs reads; any other is refused
//     "with": ["other-kit"] }            kits this one cannot work without
//
// A site may carry kits of its own, in journey-kits/<name>/: a kit.json in the same form, and a
// setup.cjs if it has one. Their files are in the site already, or in a files/ folder beside
// them. A site kit with the name of one of the skill's is ignored: the skill's is used.
//
// A kit can also be named by its folder, wherever that is (a path holding a kit.json). Its
// kit.json and setup.cjs are copied into journey-kits/<folder name>/ and its files into the site,
// so later runs know it by name.
//
// A site remembers its kits in journey.kits.json, and the two lists the engine reads
// (components/journey/world/kits.js and components/journey/kits.js) are written from that.
// Used by new-site.cjs and add-kit.cjs.
const fs = require("fs")
const path = require("path")

const skill = path.join(__dirname, "..")
const ENGINE = "components/journey"

const walk = (folder, each, under = "") => {
  for (const entry of fs.readdirSync(path.join(folder, under), { withFileTypes: true })) {
    const file = path.join(under, entry.name)
    if (entry.isDirectory()) walk(folder, each, file)
    else each(file)
  }
}

// The folder each kit was read from, kept out of the kit.json objects so no record carries a path.
const homes = new WeakMap()

// Every kit the skill has, and the site's own when a site is given: { name: its kit.json }.
function list(target) {
  const all = {}
  for (const folder of [path.join(skill, "kits"), target && path.join(target, "journey-kits")]) {
    if (!folder || !fs.existsSync(folder)) continue
    for (const entry of fs.readdirSync(folder, { withFileTypes: true })) {
      const file = path.join(folder, entry.name, "kit.json")
      // The skill's kits are read first, so a site kit of the same name is passed over.
      if (!entry.isDirectory() || all[entry.name] || !fs.existsSync(file)) continue
      all[entry.name] = JSON.parse(fs.readFileSync(file, "utf8"))
      homes.set(all[entry.name], path.join(folder, entry.name))
    }
  }
  return all
}

// The kits asked for and the ones they cannot work without, each once, in an order that puts a
// kit after what it needs.
function resolve(names, all = list()) {
  const order = []
  const take = (name) => {
    if (!all[name]) throw new Error(`no kit called ${name}: there ${Object.keys(all).length ? "are " + Object.keys(all).join(", ") : "are none"}`)
    if (order.includes(name)) return
    for (const other of all[name].with || []) take(other)
    order.push(name)
  }
  names.forEach(take)
  return order
}

// The words of a command and its --options: `--name value` or `--name=value`, and true where there is
// no value. `flags` never take one.
function read(args, flags = []) {
  const options = {}
  const words = []
  for (let index = 0; index < args.length; index++) {
    if (!args[index].startsWith("--")) {
      words.push(args[index])
      continue
    }
    const [, name, value] = args[index].match(/^--([^=]*)(?:=([\s\S]*))?$/)
    options[name] = value ?? (!flags.includes(name) && args[index + 1] && !args[index + 1].startsWith("--") ? args[++index] : true)
  }
  return { options, words }
}

// What is wrong with the options given, in a line, or null: each must be one of `own` (the script's) or
// one that a kit of the site's reads. A kit from outside that does not list its options is let off.
function unknown(options, names, own, all = list()) {
  const taken = resolve(names.filter((name) => all[name]), all)
  if (names.some((name) => !all[name])) return null
  if (taken.some((name) => !all[name].options && fs.existsSync(path.join(homes.get(all[name]), "setup.cjs")))) return null
  const known = [...own, ...taken.flatMap((name) => all[name].options || [])]
  const odd = Object.keys(options).filter((name) => !known.includes(name))
  if (!odd.length) return null
  const elsewhere = odd.flatMap((name) => Object.keys(all).filter((kit) => all[kit].options?.includes(name)).map((kit) => `--${name} is for the ${kit} kit`))
  return `${odd.map((name) => "--" + name).join(", ")}: nothing here takes ${odd.length > 1 ? "these" : "this"}. The options are ${known.map((name) => "--" + name).join(", ")}${elsewhere.length ? ` (${elsewhere.join("; ")})` : ""}`
}

const readJson = (file, otherwise) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : otherwise)

// One list file: the style sheets, then an import a part, and the parts in order.
function listFile(lead, groups, from, sheets = []) {
  const imports = sheets.map((sheet) => `import "${from}${sheet}"`)
  const names = new Set()
  const lines = groups.map(([name, modules]) => {
    const parts = modules.map((module) => {
      let id = path.posix.basename(module).replace(/[^A-Za-z0-9_$]/g, "")
      while (names.has(id)) id += "_"
      names.add(id)
      imports.push(`import ${id} from "${from}${module}"`)
      return id
    })
    return `export const ${name} = [${parts.join(", ")}]`
  })
  return `${lead}\n${imports.length ? imports.join("\n") + "\n\n" : ""}${lines.join("\n")}\n`
}

// Writes the two lists the engine reads from the kits the site has.
function writeLists(target, names, all = list(target)) {
  const of = (key) => names.flatMap((name) => all[name]?.[key] || [])
  fs.writeFileSync(
    path.join(target, ENGINE, "world", "kits.js"),
    listFile(
      `// What this site's kits draw inside the scene: written by the skill's scripts (new-site.cjs,
// add-kit.cjs) from journey.kits.json, and empty in a site that has none. Each is given
// { world, setting, look, fogDensity, lite }: the world file read through a copy, so a name it
// does not export is undefined; the scene's SETTING; and what a page's own Scene is given.`,
      [["SCENE_PARTS", of("scene")]],
      "../"
    )
  )
  fs.writeFileSync(
    path.join(target, ENGINE, "kits.js"),
    listFile(
      `// What this site's kits add round the scene: written by the skill's scripts (new-site.cjs,
// add-kit.cjs) from journey.kits.json, and empty in a site that has none. Each is given
// { mode, journey }: "html", "lite" or "full", and the ride the page is on.
//   BACKDROP_PARTS  behind the page, with the scene: a film's own stage
//   OVER_PARTS      over the page: the cover a change of page is made under, a checker's report
// The kits' style sheets are asked for here and nowhere else, so every page has them in one order.`,
      [["BACKDROP_PARTS", of("backdrop")], ["OVER_PARTS", of("over")]],
      "./",
      of("css")
    )
  )
}

// Puts kits into a site: their files, what they need, the lists, then each one's setup.
// A name may be a kit's folder instead: it becomes one of the site's own kits (above).
// A file the site already has is left alone unless `force`: the site's own edits outrank a kit's.
// (With `force` a kit named again is copied in again.) What the site is recorded as having is written
// last: where a setup stops with a reason, the kit is not there yet, and can be added again.
// Returns { added: [kit names], kept: [files left alone], files: count, set: [kits the site
// already had, set up again because options were given] }.
function install(target, names, { options = {}, force = false } = {}) {
  let all = list(target)
  // A kit named by its folder: that folder, by the kit's name, for its files and setup this time.
  const named = {}
  names = names.map((name) => {
    if (all[name] || !fs.existsSync(path.join(name, "kit.json"))) return name
    const folder = path.resolve(name)
    const base = path.basename(folder)
    if (homes.get(all[base]) === path.join(skill, "kits", base)) throw new Error(`${name}: the skill has a kit called ${base} already; give the folder another name`)
    const kept = path.join(target, "journey-kits", base)
    fs.mkdirSync(kept, { recursive: true })
    for (const file of ["kit.json", "setup.cjs"]) {
      if (fs.existsSync(path.join(folder, file))) fs.copyFileSync(path.join(folder, file), path.join(kept, file))
      else fs.rmSync(path.join(kept, file), { force: true })
    }
    named[base] = folder
    return base
  })
  if (Object.keys(named).length) all = list(target)
  const from = (name) => named[name] || homes.get(all[name])
  const record = path.join(target, "journey.kits.json")
  const have = readJson(record, { kits: [] }).kits
  const wanted = resolve([...have, ...names], all)
  const added = wanted.filter((name) => !have.includes(name))
  const kept = []
  let files = 0
  for (const name of wanted.filter((name) => added.includes(name) || (force && names.includes(name)))) {
    const source = path.join(from(name), "files")
    if (!fs.existsSync(source)) continue
    walk(source, (file) => {
      const to = path.join(target, file === "gitignore" ? ".gitignore" : file)
      if (fs.existsSync(to) && !force) {
        if (!fs.readFileSync(to).equals(fs.readFileSync(path.join(source, file)))) kept.push(file.replace(/\\/g, "/"))
        return
      }
      fs.mkdirSync(path.dirname(to), { recursive: true })
      fs.copyFileSync(path.join(source, file), to)
      files++
    })
  }
  const needs = Object.assign({}, ...added.map((name) => all[name].needs || {}))
  if (Object.keys(needs).length) {
    const file = path.join(target, "package.json")
    const pack = JSON.parse(fs.readFileSync(file, "utf8"))
    pack.dependencies = Object.fromEntries(Object.entries({ ...pack.dependencies, ...needs }).sort(([a], [b]) => a.localeCompare(b)))
    fs.writeFileSync(file, JSON.stringify(pack, null, 2) + "\n")
  }
  // A kit named again with options is set up again: that is how a site's label is changed.
  const again = Object.keys(options).length ? names.filter((name) => have.includes(name)) : []
  const set = []
  for (const name of wanted.filter((name) => added.includes(name) || again.includes(name))) {
    const setup = path.join(from(name), "setup.cjs")
    if (!fs.existsSync(setup)) continue
    require(setup)({ target, options, skill })
    if (again.includes(name)) set.push(name)
  }
  fs.writeFileSync(record, JSON.stringify({ kits: wanted }, null, 2) + "\n")
  writeLists(target, wanted, all)
  return { added, kept, files, needs, set }
}

module.exports = { list, resolve, install, writeLists, walk, read, unknown, skill }

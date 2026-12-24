// Record the computed style of every element on a set of pages, so two states of the stylesheets
// can be proved to draw the same thing.
//
//   node <skill>/scripts/styles.cjs <out.json> [--port 3000]
//   node <skill>/scripts/styles.cjs --compare <a.json> <b.json> [<noise.json>]
//
// A third file given to --compare is a second recording of the first state: whatever differs
// between those two is noise (a value still moving), and is left out of the comparison.
const fs = require("fs")
const path = require("path")

const PAGES = [...require("./site.cjs").routes("").map((route) => "/" + route), "/nope"] // "/nope": the 404 page
const SIZES = [[1440, 900], [390, 844]]

async function record(out, port) {
  const { chromium } = require("./site.cjs")
  const flags = ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--enable-webgl", "--hide-scrollbars"]
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: flags })
  const table = new Map()
  const intern = (text) => {
    if (!table.has(text)) table.set(text, table.size)
    return table.get(text)
  }
  const states = {}
  const read = () => {
    const rows = []
    const skip = "canvas, script, style, nextjs-portal, .journey-notes, .journey-notes *, .journey-loader, .journey-loader *"
    for (const element of document.querySelectorAll("body, body *")) {
      if (element.matches(skip) || element.closest("nextjs-portal")) continue
      const id = `${element.tagName.toLowerCase()}.${String(element.className.baseVal ?? element.className).trim().replace(/\s+/g, ".")}`
      const styles = [null, "::before", "::after"].map((pseudo) => {
        const computed = getComputedStyle(element, pseudo)
        if (pseudo && computed.content === "none") return ""
        let text = ""
        for (const name of computed) text += `${name}:${computed.getPropertyValue(name)};`
        return text
      })
      rows.push([id, ...styles])
    }
    return rows
  }
  for (const [width, height] of SIZES) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 1, reducedMotion: "reduce" })
    for (const route of PAGES) {
      await page.goto(`http://localhost:${port}${route}`, { waitUntil: "load", timeout: 180000 })
      await page.waitForTimeout(route === "/nope" ? 2500 : 9000)
      await page.mouse.move(width / 2, height - 30)
      const stops = [["top", 0], ["foot", 1]]
      for (const [name, where] of stops) {
        await page.evaluate((at) => window.scrollTo(0, at * (document.documentElement.scrollHeight - innerHeight)), where)
        await page.waitForTimeout(2600)
        states[`${width} ${route} ${name}`] = (await page.evaluate(read)).map(([id, ...styles]) => [id, ...styles.map(intern)])
      }
      // A site whose phone header folds into a menu: the menu open too.
      const menu = page.locator(".menu-toggle")
      if (width < 768 && route === "/" && (await menu.count())) {
        await page.evaluate(() => window.scrollTo(0, 0))
        await menu.click()
        await page.waitForTimeout(1200)
        states[`${width} ${route} menu`] = (await page.evaluate(read)).map(([id, ...styles]) => [id, ...styles.map(intern)])
      }
    }
    await page.close()
  }
  await browser.close()
  fs.writeFileSync(out, JSON.stringify({ table: [...table.keys()], states }))
  console.log("recorded", Object.keys(states).length, "states,", Object.values(states).reduce((sum, rows) => sum + rows.length, 0), "elements ->", out)
}

function compare(fileA, fileB, fileNoise) {
  const [a, b, noise] = [fileA, fileB, fileNoise].map((file) => (file ? JSON.parse(fs.readFileSync(file, "utf8")) : null))
  // White space inside a value (a line ending in a long custom property) is not a difference.
  const parse = (text) => Object.fromEntries(text.split(";").filter(Boolean).map((pair) => [pair.slice(0, pair.indexOf(":")), pair.slice(pair.indexOf(":") + 1).replace(/\s+/g, " ")]))
  let checked = 0
  let unstable = 0
  const found = []
  for (const state of Object.keys(a.states)) {
    const [rowsA, rowsB, rowsN] = [a.states[state], b.states[state], noise?.states[state]]
    if (!rowsB) {
      found.push(`${state}: missing in second recording`)
      continue
    }
    if (rowsA.length !== rowsB.length) {
      found.push(`${state}: ${rowsA.length} elements became ${rowsB.length}`)
      continue
    }
    rowsA.forEach((row, index) => {
      for (let part = 1; part <= 3; part++) {
        const before = a.table[row[part]]
        const after = b.table[rowsB[index][part]]
        checked++
        if (before === after) continue
        // Values that also moved between two recordings of the same state are not evidence.
        const steady = rowsN && rowsN.length === rowsA.length ? parse(noise.table[rowsN[index][part]]) : null
        const [from, to] = [parse(before), parse(after)]
        const changed = Object.keys({ ...from, ...to }).filter((name) => from[name] !== to[name] && (!steady || steady[name] === from[name]))
        if (!changed.length) {
          unstable++
          continue
        }
        found.push(`${state} | ${row[0]}${["", "", "::before", "::after"][part]} | ${changed.slice(0, 6).map((name) => `${name}: ${String(from[name]).slice(0, 40)} -> ${String(to[name]).slice(0, 40)}`).join("; ")}`)
      }
    })
  }
  console.log(JSON.stringify({ states: Object.keys(a.states).length, checked, unstable, differences: found.length, first: found.slice(0, 40) }, null, 1))
}

const args = process.argv.slice(2)
if (args[0] === "--compare") compare(args[1], args[2], args[3])
else record(path.resolve(args[0]), args.includes("--port") ? args[args.indexOf("--port") + 1] : 3000).catch((error) => {
  console.error(error)
  process.exit(1)
})

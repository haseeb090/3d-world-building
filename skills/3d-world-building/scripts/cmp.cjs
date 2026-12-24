// Compares two folders of frames, pixel for pixel.   node cmp.cjs dirA dirB [--list]
const fs = require("fs")
const path = require("path")
const { sharp } = require("./site.cjs")
;(async () => {
  const [a, b] = process.argv.slice(2)
  const names = fs.readdirSync(a).filter((name) => name.endsWith(".png") && fs.existsSync(path.join(b, name)))
  let same = 0
  const odd = []
  for (const name of names) {
    const [one, two] = await Promise.all([a, b].map((dir) => sharp(path.join(dir, name)).raw().toBuffer({ resolveWithObject: true })))
    if (one.data.length !== two.data.length) { odd.push([name, "sizes differ"]); continue }
    let differing = 0, most = 0, sum = 0
    const channels = one.info.channels
    for (let at = 0; at < one.data.length; at += channels) {
      let d = 0
      for (let c = 0; c < 3; c++) d = Math.max(d, Math.abs(one.data[at + c] - two.data[at + c]))
      if (d) { differing++; sum += d; if (d > most) most = d }
    }
    if (!differing) same++
    else odd.push([name, `${differing} px differ (${(100 * differing / (one.data.length / channels)).toFixed(3)}%), most ${most}/255, mean of those ${(sum / differing).toFixed(2)}`])
  }
  console.log(`${names.length} frames compared: ${same} identical, ${odd.length} differ`)
  odd.sort((x, y) => (x[0] < y[0] ? -1 : 1)).forEach(([name, what]) => console.log("  " + name.padEnd(48), what))
})()

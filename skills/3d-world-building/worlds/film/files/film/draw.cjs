// Draws both films into public/film: every frame of the wide and the tall stage, each at full and
// at half size.
//
//   node film/draw.cjs             where there are no frames yet, draws them all
//   node film/draw.cjs home/tall   draws one stage of one film again (home, home/wide...; all)
//
// The sheets that stand still are pressed once and shared by all workers; a frame then only
// exposes them, with the few small things that move cut afresh.
const fs = require("fs")
const os = require("os")
const path = require("path")
const { Worker, isMainThread, parentPort, workerData } = require("worker_threads")
const sharp = require("sharp")
const { grain, press, expose } = require("./paper.cjs")
const { drawing } = require("./cut.cjs")
const { travel } = require("./time.cjs")

const OUT = path.join(__dirname, "..", "public", "film")
// Frames are drawn here and put in their place once the last of them is done, so a drawing that was
// broken off is begun again and not taken for a whole one.
const DESK = path.join(__dirname, ".drawing")
const WORK = path.join(DESK, "film")
const QUALITY = { full: 61, half: 58 }
const FILMS = { home: require("./home.cjs"), about: require("./about.cjs") }

// Frame n of a film stands at this moment of it: from rest to rest between two pictures it holds.
const momentOf = ({ run }, n) => Math.floor(n / run) + travel((n % run) / run)
const countOf = ({ run, holds }) => run * (holds - 1) + 1

const pressed = (surface, make, [left, top, w, h], options) => {
  const box = [Math.floor(left), Math.floor(top), Math.ceil(w), Math.ceil(h)]
  const sheet = drawing(...box)
  make(sheet)
  return press(sharp, sheet.svg(), { left: box[0], top: box[1], w: box[2], h: box[3], ...options }, surface)
}
const stageOf = (film, name) => {
  const stage = { ...film.stages[name] }
  stage.list = film.sheets(stage)
  stage.still = [...stage.list, ...(film.tissue ? film.tissue(stage) : [])]
  return stage
}
const folderOf = (film, stage) => path.join(WORK, film, stage === "tall" ? "portrait" : "")
const fileOf = (n) => String(n).padStart(4, "0") + ".webp"

if (require.main === module && isMainThread) {
  const only = process.argv[2]
  const sets = Object.keys(FILMS).flatMap((film) => ["wide", "tall"].map((stage) => ({ film, stage, count: countOf(FILMS[film]) })))
    .filter(({ film, stage }) => !only || only === "all" || only === `${film}/${stage}` || only === film)
  // Frames that are there (these, or the owner's own in their place) are never drawn over unasked.
  if (only || !fs.existsSync(OUT)) draw(sets).then(unhook, (error) => {
    console.error(error)
    process.exit(1)
  })
  else unhook()
} else if (!isMainThread) {
  sharp.concurrency(1)
  const { surface } = workerData
  const stages = {}
  const jobs = {
    sheet: ({ film, stage, k }) => {
      const { cut, press: { box, ...options } } = (stages[film + stage] ??= stageOf(FILMS[film], stage)).still[k]
      const { W, H } = FILMS[film].stages[stage]
      const [mx, my] = FILMS[film].margin
      return pressed(surface, cut, box || [-mx, -my, W + mx * 2, H + my * 2], { lay: k, ...options })
    },
    frame: async ({ film, stage, n, sheets }) => {
      const set = (stages[film + stage] ??= stageOf(FILMS[film], stage))
      const { leaves, light } = await FILMS[film].picture(momentOf(FILMS[film], n), set, sheets, (name, make, box, options) => pressed(surface, make, box, options))
      const pixels = expose(set, leaves, light, Buffer.alloc(set.W * set.H * 3))
      const image = () => sharp(pixels, { raw: { width: set.W, height: set.H, channels: 3 } })
      const folder = folderOf(film, stage)
      await image().webp({ quality: QUALITY.full, effort: 4 }).toFile(path.join(folder, fileOf(n)))
      await image().resize(set.W / 2).webp({ quality: QUALITY.half, effort: 4 }).toFile(path.join(folder, "half", fileOf(n)))
    },
  }
  let sheets = null
  parentPort.on("message", async (job) => {
    if (job.sheets) sheets = job.sheets
    else parentPort.postMessage({ id: job.id, result: await jobs[job.is]({ ...job, sheets }) })
  })
}

// Where sharp was not to be had when the site was made, make.cjs left the drawing to `npm install`.
// It is wanted once, so it takes itself out of package.json.
function unhook() {
  const file = path.join(__dirname, "..", "package.json")
  const site = JSON.parse(fs.readFileSync(file, "utf8"))
  if (site.scripts?.postinstall !== "node film/draw.cjs") return
  delete site.scripts.postinstall
  fs.writeFileSync(file, JSON.stringify(site, null, 2) + "\n")
}

async function draw(sets) {
  const begun = Date.now()
  // One core is left for the rest of the machine; a worker needs some 300 MB.
  const many = Math.max(1, Math.min(28, os.availableParallelism() - 1, Math.floor(os.freemem() / 3e8)))
  const surface = grain()
  const pool = Array.from({ length: many }, () => new Worker(__filename, { workerData: { surface } }))
  const run = (jobs) => new Promise((done, fail) => {
    const results = []
    let [next, left] = [0, jobs.length]
    for (const worker of pool) {
      const give = () => next < jobs.length && worker.postMessage({ id: next, ...jobs[next++] })
      worker.removeAllListeners()
      worker.on("error", fail)
      worker.on("message", ({ id, result }) => {
        results[id] = result
        if (--left) give()
        else done(results)
      })
      give()
    }
  })
  let frames = 0
  fs.rmSync(DESK, { recursive: true, force: true })
  fs.mkdirSync(DESK)
  fs.writeFileSync(path.join(DESK, ".gitignore"), "*\n")
  for (const { film, stage, count } of sets) {
    const { still } = stageOf(FILMS[film], stage)
    const made = await run(still.map((_, k) => ({ is: "sheet", film, stage, k })))
    const sheets = Object.fromEntries(still.map(({ name }, k) => [name, made[k]]))
    for (const worker of pool) worker.postMessage({ sheets })
    fs.mkdirSync(path.join(folderOf(film, stage), "half"), { recursive: true })
    await run(Array.from({ length: count }, (_, n) => ({ is: "frame", film, stage, n })))
    frames += count
  }
  if (fs.existsSync(OUT)) fs.cpSync(WORK, OUT, { recursive: true })
  else {
    fs.mkdirSync(path.dirname(OUT), { recursive: true })
    fs.renameSync(WORK, OUT)
  }
  fs.rmSync(DESK, { recursive: true, force: true })
  console.log(`film: ${frames} frames of cut paper drawn into public/film in ${Math.round((Date.now() - begun) / 1000)} s (${many} workers)`)
  await Promise.all(pool.map((worker) => worker.terminate()))
}

module.exports = { FILMS, momentOf, countOf }

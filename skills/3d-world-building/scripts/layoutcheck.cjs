// Where the things on a page lie: every beat's top and height, and on the last screen the room
// told for the footer (--journey-foot, given only to a page with a stand box), the stand box, the last
// panel, any boxes of the site's own, and the footer. Run against the live site and the new
// build, the two must read the same.
//   node layoutcheck.cjs [base] [--boxes "selector,selector"] > file
// --boxes  more things to place, by CSS selector (a form, an intro beside a stand box)
const { chromium } = require("./site.cjs")
const words = process.argv.slice(2)
const option = (name) => (words.includes(name) ? words[words.indexOf(name) + 1] : null)
const base = words.find((word, index) => !word.startsWith("--") && words[index - 1] !== "--boxes") || "http://localhost:3000"
const extra = (option("--boxes") || "").split(",").map((selector) => selector.trim()).filter(Boolean)
const ALL = require("./site.cjs").routes("")
;(async () => {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--ignore-gpu-blocklist", "--enable-gpu", ...require("./site.cjs").angle, "--hide-scrollbars", ...require("./site.cjs").adapter("weak")] })
  for (const [name, options] of [["desktop 1600x900", { viewport: { width: 1600, height: 900 } }], ["laptop 1280x720", { viewport: { width: 1280, height: 720 } }], ["phone", { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }]]) {
    const context = await browser.newContext(options)
    const page = await context.newPage()
    for (const route of ALL) {
      await page.goto(base + "/" + route, { waitUntil: "load", timeout: 180000 })
      await page.waitForSelector(".journey-stage[data-ready]", { timeout: 120000 })
      await page.evaluate(() => document.fonts.ready.then(() => true))
      await page.waitForTimeout(2500)
      await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }))
      await page.waitForTimeout(900)
      const said = await page.evaluate((more) => {
        const main = document.querySelector(".journey-main")
        const place = (element) => {
          if (!element) return "none"
          const rect = element.getBoundingClientRect()
          return [rect.left, rect.top, rect.width, rect.height].map((value) => Math.round(value * 10) / 10).join(",")
        }
        const beats = [...document.querySelectorAll("[data-journey-beat]")]
        return {
          page: document.documentElement.scrollHeight,
          beats: beats.map((section) => `${Math.round(section.getBoundingClientRect().top + scrollY)}+${section.offsetHeight}`).join(" "),
          foot: getComputedStyle(main).getPropertyValue("--journey-foot").trim() || "unset",
          stand: place(document.querySelector("[data-journey-stand]")),
          panel: place(beats[beats.length - 1]?.querySelector(".journey-panel")),
          more: more.map((selector) => `${selector} ${place(document.querySelector(selector))}`),
          footer: place(document.querySelector(".site-footer")),
        }
      }, extra)
      // The footer's room is only told to a page with a stand: elsewhere nothing reads it.
      const foot = said.stand === "none" ? "(no stand)" : said.foot
      console.log([`${name} /${route}`, `page ${said.page}`, `beats ${said.beats}`, `foot ${foot}`, `stand ${said.stand}`, `last panel ${said.panel}`, ...said.more, `footer ${said.footer}`].join(" | "))
    }
    await context.close()
  }
  await browser.close()
})().catch((error) => { console.error(error); process.exit(1) })

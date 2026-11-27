// Where the things on a page lie: every beat's top and height, and on the last screen of home and
// of the contact page the room kept for the footer and the boxes that stand there. Run against
// the live site and the new build, the two must read the same.
//   node layoutcheck.cjs [base] > file
const { chromium } = require("./site.cjs")
const base = process.argv[2] || "http://localhost:3007"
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
      const said = await page.evaluate(() => {
        const main = document.querySelector(".journey-main")
        const box = (selector) => {
          const element = document.querySelector(selector)
          if (!element) return "none"
          const rect = element.getBoundingClientRect()
          return [rect.left, rect.top, rect.width, rect.height].map((value) => Math.round(value * 10) / 10).join(",")
        }
        const beats = [...document.querySelectorAll("[data-journey-beat]")].map((section) => `${Math.round(section.getBoundingClientRect().top + scrollY)}+${section.offsetHeight}`)
        return {
          page: document.documentElement.scrollHeight,
          beats: beats.join(" "),
          foot: getComputedStyle(main).getPropertyValue("--journey-foot").trim() || "unset",
          room: getComputedStyle(main).getPropertyValue("--journey-end-room").trim() || "unset",
          stand: box(".journey-contact__stand"),
          panel: box(".journey-panel--contact"),
          intro: box(".journey-contact__intro"),
          form: box(".journey-panel--contact form"),
          footer: box(".site-footer"),
        }
      })
      // The footer's room is only told to a page with a stand: elsewhere nothing reads it.
      const foot = said.stand === "none" ? "(no stand)" : said.foot
      console.log(`${name} /${route} | page ${said.page} | beats ${said.beats} | foot ${foot} | stand ${said.stand} | panel ${said.panel} | intro ${said.intro} | form ${said.form} | footer ${said.footer}`)
    }
    await context.close()
  }
  await browser.close()
})().catch((error) => { console.error(error); process.exit(1) })

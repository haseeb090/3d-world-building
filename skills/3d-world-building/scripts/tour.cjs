// Walk the site by its own links, as a visitor would, and take a frame on each page once the
// scene has come back up. A click, not a visit: the scene must cut to the next page under the
// loader, not start again. Use with shoot.cjs --script, starting on the home page:
//
//   node <skill>/scripts/shoot.cjs --route home --tag tour --script <skill>/scripts/tour.cjs
//
// Read the report as well as the frames: every stop should say ready, not leaving, one canvas.
module.exports = async (page, { shot }) => {
  const report = []
  const settle = async (name) => {
    await page.waitForTimeout(3200)
    const state = await page.evaluate(() => ({
      path: location.pathname,
      journey: document.querySelector(".journey-main")?.dataset.journey,
      ready: document.querySelector(".journey-stage")?.hasAttribute("data-ready"),
      leaving: document.querySelector(".journey-root")?.hasAttribute("data-leaving"),
      canvases: document.querySelectorAll(".journey-stage canvas").length,
      scroll: Math.round(scrollY),
      notes: document.querySelectorAll(".journey-note").length,
    }))
    report.push(name + " " + JSON.stringify(state))
    await shot(name)
  }
  const name = (href) => href.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home"
  let step = 0
  // Every internal link the header shows, in turn.
  await page.evaluate(() => window.scrollTo(0, 0))
  const links = await page.evaluate(() => [...new Set([...document.querySelectorAll("header a[href^='/']")].filter((link) => link.offsetParent).map((link) => link.getAttribute("href")))])
  for (const href of links) {
    await page.locator(`header a[href="${href}"]:visible`).first().click()
    await settle(`${++step}-${name(href)}`)
  }
  // Back through history: the page before must come back up, at the scroll it was left at.
  await page.goBack()
  await settle(`${++step}-history-back`)
  // And out by a link at the very end of a page.
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight))
  await page.waitForTimeout(1200)
  const last = page.locator("footer a[href^='/']:visible").first()
  if (await last.count()) {
    await last.click()
    await settle(`${++step}-from-footer`)
  }
  console.log(report.join("\n"))
}

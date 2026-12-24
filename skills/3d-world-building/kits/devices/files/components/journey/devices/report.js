// What the device check found, put into words: the rows shown on the device's own screen and
// the one line its owner can copy and send back. Plain JavaScript with no imports, so the tests
// load it in Node.
//
// A finding:
//   ua        navigator.userAgent
//   renderer  the graphics the device says it has, or "" where it gave no WebGL context
//   modes     the pictures the site chose, in order: "full", "lite", "html" ("lite" then "html":
//             the scene started and then failed)
//   film      the page is a film (the film kit): no scene to wait for
//   readyMs   when the scene came up, in ms from the start of the page's load, or null
//   waitedMs  how long the check waited for it
//   errors    messages caught while the check ran
//   lost      the WebGL context was lost
//   restored  and the browser gave it back
//   drawn     pictures the scene drew while the check rode the page
//   asked     frames the display showed meanwhile
//   light     the site turned its picture down while riding (getRide().light)
//   still     reduced motion was asked for
//   screen    the window the page was given: { width, height, dpr }

// "Safari 18.2 on iPhone" from a user agent. An iPad asking for the desktop site says it is a
// Mac, and every browser on an iPhone is Safari's engine whatever its name.
export function browserName(ua = "") {
  const found = (pattern) => ua.match(pattern)?.[1]
  const name =
    (found(/Edg(?:iOS|A)?\/([\d.]+)/) && "Edge " + found(/Edg(?:iOS|A)?\/(\d+)/)) ||
    (found(/SamsungBrowser\/([\d.]+)/) && "Samsung Internet " + found(/SamsungBrowser\/(\d+)/)) ||
    (found(/(?:Firefox|FxiOS)\/([\d.]+)/) && "Firefox " + found(/(?:Firefox|FxiOS)\/(\d+)/)) ||
    (found(/CriOS\/([\d.]+)/) && "Chrome " + found(/CriOS\/(\d+)/)) ||
    (found(/HeadlessChrome\/([\d.]+)/) && "Headless Chrome " + found(/HeadlessChrome\/(\d+)/)) ||
    (found(/Chrome\/([\d.]+)/) && "Chrome " + found(/Chrome\/(\d+)/)) ||
    (/Safari\//.test(ua) && "Safari " + (found(/Version\/([\d.]+)/) || "")) ||
    "an unknown browser"
  const system =
    (/iPhone/.test(ua) && "iPhone") || (/iPad/.test(ua) && "iPad") || (/Android/.test(ua) && "Android") ||
    (/Windows/.test(ua) && "Windows") || (/CrOS/.test(ua) && "ChromeOS") || (/Mac OS X/.test(ua) && "Mac") ||
    (/Linux/.test(ua) && "Linux") || "an unknown system"
  return `${name.trim()} on ${system}`
}

const seconds = (ms) => (ms / 1000).toFixed(1) + " s"

const PICTURES = {
  full: "full: shadows and smoothed edges",
  lite: "lite: coarser shadows, glass that does not bend, a smaller canvas",
  html: "plain HTML: no scene, the copy over the page's own background",
}

function picture(modes) {
  const last = modes[modes.length - 1] || "html"
  if (last === "html" && modes.length > 1) return `plain HTML: the ${modes[modes.length - 2]} scene started and then failed`
  return PICTURES[last] || last
}

function scene(finding) {
  if (finding.film) return "a film page: no scene to wait for"
  if (finding.readyMs != null) return `yes, ${seconds(finding.readyMs)} after the page began to load`
  if ((finding.modes[finding.modes.length - 1] || "html") === "html") return "not drawn: plain HTML"
  return `no: not up after ${seconds(finding.waitedMs)}`
}

// The rows shown on the device: [label, what was found].
export function reportRows(finding) {
  const { errors, screen } = finding
  const drawing = !finding.film && finding.modes[finding.modes.length - 1] !== "html"
  return [
    ["Browser", browserName(finding.ua)],
    ["Graphics", finding.renderer || "no WebGL context"],
    ["Picture", picture(finding.modes)],
    ["Scene up", scene(finding)],
    ["Errors", errors.length ? `${errors.length}: ${errors.slice(0, 3).join(" / ")}` : "none caught"],
    ["Context lost", finding.lost ? (finding.restored ? "yes, and the browser gave it back" : "yes") : drawing ? "no" : "no scene"],
    ["Pictures", !drawing ? "no scene to draw" : finding.asked ? `${finding.drawn} drawn while riding, in ${finding.asked} frames of the display` : "not ridden"],
    ["Turned down", finding.light ? "yes: the site found the full picture too much here" : "no"],
    ["Reduced motion", finding.still ? "on: the scene cuts from beat to beat" : "off"],
    ["Window", `${screen.width} x ${screen.height}, ${screen.dpr}x`],
  ]
}

// One line to copy and send back: short, in a fixed order, no line breaks.
export function reportLine(finding) {
  const clean = (text) => String(text).replace(/[|\n\r]+/g, " ").trim()
  const last = finding.modes[finding.modes.length - 1] || "html"
  return [
    "devicecheck 1",
    browserName(finding.ua),
    finding.renderer || "no webgl",
    finding.modes.join(">") || "html",
    finding.film ? "film" : finding.readyMs != null ? "up " + seconds(finding.readyMs) : last === "html" ? "no scene" : "NOT UP",
    "errors " + finding.errors.length,
    finding.lost ? (finding.restored ? "context lost, given back" : "CONTEXT LOST") : last === "html" || finding.film ? "no context" : "context kept",
    last === "html" || finding.film ? "no scene drawn" : finding.asked ? `drawn ${finding.drawn}/${finding.asked}` : "not ridden",
    finding.light ? "turned down" : "not turned down",
    finding.still ? "reduced motion" : "full motion",
    `${finding.screen.width}x${finding.screen.height}@${finding.screen.dpr}`,
  ].map(clean).join(" | ")
}

import assert from "node:assert/strict"
import test from "node:test"
import { browserName, reportLine, reportRows } from "./report.js"

const finding = {
  ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.2 Mobile/15E148 Safari/604.1",
  renderer: "Apple GPU",
  modes: ["lite"],
  film: false,
  readyMs: 2400,
  waitedMs: 2400,
  errors: [],
  lost: false,
  drawn: 410,
  asked: 450,
  light: false,
  still: false,
  screen: { width: 390, height: 844, dpr: 3 },
}

test("browsers are named from their user agents", () => {
  assert.equal(browserName(finding.ua), "Safari 18.2 on iPhone")
  assert.equal(browserName("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Mobile Safari/537.36"), "Chrome 131 on Android")
  assert.equal(browserName("Mozilla/5.0 (iPhone; CPU iPhone OS 18_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/131.0 Mobile/15E148 Safari/604.1"), "Chrome 131 on iPhone")
  assert.equal(browserName("Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0"), "Firefox 133 on Windows")
  assert.equal(browserName("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0"), "Edge 131 on Windows")
  assert.equal(browserName(""), "an unknown browser on an unknown system")
})

test("the line to send back is one line in a fixed order", () => {
  const line = reportLine(finding)
  assert.equal(line, "devicecheck 1 | Safari 18.2 on iPhone | Apple GPU | lite | up 2.4 s | errors 0 | context kept | drawn 410/450 | not turned down | full motion | 390x844@3")
  assert.ok(!/\n/.test(reportLine({ ...finding, errors: ["a\nb"], renderer: "x | y" })))
})

test("a scene that failed after it started is said so", () => {
  const failed = { ...finding, modes: ["lite", "html"], readyMs: null, lost: true }
  const rows = Object.fromEntries(reportRows(failed))
  assert.match(rows["Picture"], /lite scene started and then failed/)
  assert.equal(rows["Scene up"], "not drawn: plain HTML")
  assert.equal(rows["Pictures"], "no scene to draw")
  assert.match(reportLine(failed), /lite>html \| no scene \| errors 0 \| CONTEXT LOST/)
})

test("a context the browser gave back is told from one it did not", () => {
  const back = { ...finding, lost: true, restored: true }
  assert.equal(Object.fromEntries(reportRows(back))["Context lost"], "yes, and the browser gave it back")
  assert.match(reportLine(back), /| context lost, given back |/)
})

test("a scene that never came up is not taken for plain HTML", () => {
  const stuck = { ...finding, modes: ["full"], readyMs: null, waitedMs: 30000, asked: 0 }
  assert.equal(Object.fromEntries(reportRows(stuck))["Scene up"], "no: not up after 30.0 s")
  assert.match(reportLine(stuck), /full \| NOT UP .* not ridden/)
})

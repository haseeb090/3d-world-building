import assert from "node:assert/strict"
import test from "node:test"
import { along, metres } from "./circuit.js"
import { BOARD, ROUTES } from "./world.js"

// A board whose traces touch is scrap, and looks it.
test("no two traces touch", () => {
  const cell = 0.1
  const squares = new Map()
  const key = (x, z) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`
  const touching = new Set()
  ROUTES.forEach(({ line, wide }, index) => {
    for (const [x, z] of along(line, 0.02)) {
      for (const dx of [-cell, 0, cell]) {
        for (const dz of [-cell, 0, cell]) {
          for (const [ox, oz, whose] of squares.get(key(x + dx, z + dz)) || []) {
            if (whose !== index && Math.hypot(ox - x, oz - z) < (wide + ROUTES[whose].wide) / 2 + 0.004) touching.add(`${whose} and ${index} at ${x.toFixed(2)}, ${z.toFixed(2)}`)
          }
        }
      }
      if (!squares.has(key(x, z))) squares.set(key(x, z), [])
      squares.get(key(x, z)).push([x, z, index])
    }
  })
  assert.deepEqual([...touching].slice(0, 5), [])
})

test("every trace is on the board, and its light knows its way", () => {
  for (const { line, glow, group } of ROUTES) {
    for (const [x, z] of line) assert.ok(Math.abs(x) < BOARD.w / 2 && Math.abs(z) < BOARD.d / 2, `a trace at ${x}, ${z}`)
    assert.ok(Math.abs(glow.runs.at(-1) - metres(line).at(-1)) < 1e-6 && glow.runs.every((run, at) => !at || run > glow.runs[at - 1]))
    // It turns by eighths, and never doubles back.
    for (let at = 2; at < line.length; at++) {
      const [[ax, az], [bx, bz], [cx, cz]] = line.slice(at - 2, at + 1)
      const straight = ((bx - ax) * (cx - bx) + (bz - az) * (cz - bz)) / (Math.hypot(bx - ax, bz - az) * Math.hypot(cx - bx, cz - bz))
      assert.ok(straight > 0.6, `a trace doubles back at ${bx.toFixed(2)}, ${bz.toFixed(2)}`)
    }
    // Nowhere near where the shader rounds it (Board.js, boardHash).
    assert.ok(Math.abs(((group * 977) % 1) - 0.5) < 0.01, `group ${group}`)
  }
})

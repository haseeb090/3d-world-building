# Measuring

Most wrong turns on the first build came from a number that did not mean what it seemed to.
This file is how to get numbers that hold. The tools are in `scripts/` (`scripts/README.md`).

## Four different costs

Measure the one you mean. They move separately.

| Cost | What it is | How to read it |
|---|---|---|
| GPU work a picture | What the scene costs to draw | The adapter's busy share and pictures a second at the real pace (`gpu.cjs`, `perf.cjs`) |
| Pictures a second | How often the scene is drawn | Count the scene's own draws (`pace60.cjs`, `resume.cjs`) |
| Frames the browser shows | How often the whole page is composited | `Display::DrawAndSwap` events in a trace (`present.cjs`) |
| Main-thread work | Script, style, layout | A `devtools.timeline` trace summed by event name (`timeline.cjs`, `prof.cjs`) |

## A stand-in for a weak device

A desktop with a discrete card usually has an integrated GPU too. Headless Chrome can be put on
it with `--use-adapter-luid=<high>,<low>` (decimal). On the machine this was first measured on it is about 23
times slower than the big card on this kind of scene, which makes it a fair stand-in for a
low-powered laptop.

The LUID changes on every boot. Find it by listing the adapters (on Windows:
`Get-Counter -ListSet "GPU Adapter Memory"` gives the `luid_...` instances), launching with each
and reading `UNMASKED_RENDERER_WEBGL`. Write the two into `journey.check.json` as `weak` and
`strong`.

For a slow processor, throttle the CPU through the DevTools protocol (`--cpu 6` in the scripts).
An Android emulator proves behaviour on Android Chrome, not a phone's GPU, since it draws with
the host's.

None of this replaces a real phone, Safari or Firefox. Say plainly when those were not checked.

## Measure at the pace the page really runs

Flat-out timing (vsync off, a one-pixel `readPixels` after each frame so the GPU finishes each
picture before the next) is only good for comparing **steady loads of equal weight**. Without
the read-back, frames queue and the timings are nonsense.

An integrated GPU slows its clock the moment it is given less to do. A heavy picture after a
light one, or after a 10 ms pause, takes nearly twice as long. So anything that changes how much
is drawn in a picture, or spreads work across pictures, must be judged at the real pace: the
page left alone with vsync on, counting pictures a second and reading the adapter's busy share:

```powershell
Get-Counter '\GPU Engine(*luid_0x00000000_<hex luid>*engtype_3D)\Utilization Percentage'
```

On a discrete card, `nvidia-smi` (or the vendor's tool) gives watts, temperature and fan speed,
which is what the owner actually notices.

## Windows that lie

- A test window covered by another is throttled to about 1.5 frames a second. A reading of 1.5
  means throttling, not a busy GPU. Check a page with no 3D first.
- The desktop app's browser pane throttles frames when hidden.
- A headless page counts as focused and visible. Dispatching `blur` on `window` is enough to
  test the out-of-focus path. With another tab in front, a headless page still says "visible"
  and gets about one frame a second.
- Tracing itself slows the display to about 75 frames a second: compare counts, not rates.
- Several headless browsers at once are slow enough to set off the lighter picture
  (`ride.light`: in the starter the air draws half its points), which changes the picture.

## Comparing pictures, pixel for pixel

To prove a change draws the same thing, both captures must follow the same strict procedure
(`hook.cjs`, `frames.cjs`, `cmp.cjs`):

1. Put the measuring hook in (`node scripts/hook.cjs`); it adds three lines marked `// MEASURE`
   to the stage. Take it out again before committing (`node scripts/hook.cjs off`).
2. Pin the scene's clock (`window.__freeze`, only ever increasing).
3. Pin the canvas resolution from the first frame, and pin the lighter picture off.
4. Wait until the camera **and the light** have stopped, not for a fixed time. On a stop the
   camera stands still while the daylight is still easing.
5. Knock the lens and the shadow's reach off their resting values and let them settle again.
   Both only update past a threshold, and so does the sun the shadows are drawn from: where they
   rest depends on the path taken to get there. (The scene takes the sun afresh whenever its
   shadow's reach is not the one it last set, which is what the script's knock does.)

Two captures made any looser way are not comparable: after the scene went from every frame to
sixty a second, every edge moved by a hair against older loose captures, purely from how many
frames were drawn on the way to each stop.

What a clean result looks like: two runs of the same code on the valley, at 1280x720, differed
on 0.002% to 0.26% of each picture's pixels, nearly all by one part in 255, and by up to 33 on a
few at the edge of a shadow or a leaf. The shadows' soft edges and the bounced light are
gathered over several pictures, so they are not the same to the last bit. A change that shows
stands out from that: a whole region differs, not single dots along edges. A page with motion of
its own will differ, and a photograph differs between the dev and production servers.

Keep one strict baseline of the whole site and compare every later change against it.

## Comparing everything else

For a change that must leave the page as it was, record it before and after and compare the two
readings: where every beat, box and the footer lie at three window sizes (`layoutcheck.cjs`),
every element's computed style (`styles.cjs --compare`), what a control shows at a run of scroll
positions. Run the "before" against the live site and the "after" against the new build.

To have two production builds side by side, build, then copy `.next`, `public`, `package.json`
and the Next config into a second folder with a junction to `node_modules`, and start each on a
port of its own. Never delete that folder recursively while the junction is in it.

## Running the runs

- **One script, one orchestrator.** Run a batch of sweeps from one node script that starts each
  step and awaits it. Stopping a chain of shell commands does not stop what it started, and the
  rest of the chain carries on: two sweeps then share the GPU and every number is wrong. Never
  chain timing runs after a command that waits for something.
- **Before a timed run, look for leftovers**: stray node processes and headless Chromes (their
  command line holds `playwright`).
- **Do not time on a busy machine.** Before a long timing run, ask whether the machine is
  otherwise idle: a game or a video running skews timings, even on another GPU. Code work and
  pixel comparisons are unaffected.
- **Keep the browser in the background.** Headless Chrome renders WebGL on the real GPU. Never
  raise a window over what someone is working on; reuse one browser and open and close tabs.
- **Write scripts to files.** A shell expands backticks and `$` inside `node -e "..."`, and a
  PowerShell command loses its variables the same way.
- **Close what you started**, over the protocol or by process id, never by process name.

## Reporting

Give the number, what it was measured on, and what it was before. Say what the measure cannot
show. "Within the run-to-run noise" is a result and should be reported as one.

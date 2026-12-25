# The words, and how they stand

The words are the site. The scene makes someone want to read them, and keeps out of their way while they do. Without scripts, without WebGL, read aloud or
found by a search engine, they have to say everything that matters.

## What each beat says

- **One thing a beat**, in a heading of two to seven words and at most two short sentences. If it needs more, it is a page of ordinary text: link to it.
- **A timetable, a price list, a calendar** may stand in a beat if all of it fits in one window, on a phone of 664 dots' height too. Give that beat a wider column in `globals.css`,
  `[data-journey-beat="dates"] .journey-words { width: min(100%, 40rem) }`, and show the part that is needed first: this month, with the rest a button away.
- **The opening** says what this is, for whom, and where, in the visitor's words. The name of the business is in the header already.
- **The heading belongs to its view.** "Forty tins, all of them open", with the shelf of tins behind it. Write the views and the words together: a heading that would
  fit any of them is not finished.
- **The last beat asks for one thing**, and has the address, the hours or the price beside the button.
- **The owner's facts only.** No invented numbers, prizes, clients, reviews or years. A gap is a question to the owner, marked as one.
- **Plain and particular**: names of things, materials, places, times. Leave out "experience", "journey", "elevate", "seamless", "crafted", "unlock", and any
  sentence that would be as true of a rival.
- **Buttons say what happens**: "Hold a table", "Order a case", not "Learn more".
- **Never narrate the site**: no "scroll to explore", no "as you move through the space". No numbers on the sections.

Write them out in full before building, and read them aloud in order.

## Type

- **Two faces**: one for display that belongs to this subject, one plain one for reading. Choose the display face as the sign over the door would be chosen:
  from the trade, the age and the place. Not the face every site has this year.
- **Large, and few**: a heading at 4 to 8 per cent of the window's width and no more than 14 of its height, the opening's the largest; text at 17 to 20 pixels, never below 16 on a phone; lines of
  30 to 40 characters.
- **Set tight** when large: line height 0.95 to 1.05, letters drawn together a little, `text-wrap: balance`.
- **Weight carries it over a picture.** Thin faces vanish in one. Look at every heading over its own view, not over a plain colour.

## Reading over a scene

- **Contrast is made by the picture first**: put the words where the view is quiet, and frame the view so that there is such a place. Then `--shade`, which darkens (or
  lightens) only behind them. Text at 4.5 to 1 at least, headings at 3 to 1, at the worst point of the view: the function in `checking.md` measures it, at every beat.
- **Never cover the subject.** Words to the left, subject to the right, and the other way at the next beat. When the middle is what matters, put them at the `top`.
- **No cards, no glass panels, no boxes** round words that can stand by themselves. A form, a price list, a timetable may have a plain sheet.
- **On a phone** the words are at the foot, the subject above them. A heading of more than three lines there is too long.

## How they arrive

In every site from this skill the words of a beat come up as the camera comes to rest, the heading first, and are gone before it sets off. That is enough for most of
them. Then **one mark, once or twice on a page**, on the phrase that carries the point, in the hand the world is drawn in:

| The world | A phrase can be | Its colour |
|---|---|---|
| Brush, ink, tea, a garden | swept under with a brush | a leaf, a seal's red |
| A workshop, a drawing office | measured, with a dimension line | the pencil's |
| Chalk on a board | underlined or ticked | chalk |
| A dock, a warehouse, a street | stencilled, stamped | paint |
| A gallery, a museum | ruled under with a hairline | the label's |
| A screen, an instrument | bracketed | the reading's |

A sweep of a brush, drawn once its words are up. The shape is a small picture used as a mask, and any other hand is another path:

**`public/brush.svg`**

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 24" preserveAspectRatio="none"><path d="M2 14C40 6 96 5 150 7c52 2 104 1 145-3 3 2 1 5-3 6-34 6-80 7-122 8 38 0 74 1 104 0-60 5-170 6-262 1C6 18 0 17 2 14Z"/></svg>
```

```css
.brushed { position: relative; white-space: nowrap; }
.brushed::after { content: ""; position: absolute; z-index: -1; inset: 72% -0.12em -0.12em; background: var(--leaf); opacity: 0.85; mask: url("/brush.svg") center / 100% 100%; clip-path: inset(0 100% 0 0); }
[data-words="up"] .brushed::after { clip-path: inset(0); transition: clip-path 0.7s 0.55s cubic-bezier(0.3, 0.6, 0.2, 1); }
[data-phase="flat"] .brushed::after { clip-path: none; }
@media (prefers-reduced-motion: reduce) { [data-words="up"] .brushed::after { transition: none; } }
```

```js
<h2>Poured <span className="brushed">three times</span></h2>
```

- **Everything plays once and stops.** Nothing pulses, floats, glows or counts up.
- **Half a second to a second**, starting quickly and landing softly.
- **Not letter by letter.** It is slow to read, and a screen reader hears a heap of letters.

## What else a page needs

- A title and a description for each page, in the owner's words. The picture shown when it is shared, 1200 by 630: the opening without its words, or with the name alone (`checking.md` has how it is named).
- `lang` on the page, one `h1`, headings in order, `alt` on every picture that says something, and a label on every field.
- The header has the name and one action. A footer, after the last beat, has what the law and the visitor want: the address, the hours, who made the scan or the photographs,
  the licences that ask to be named. It is ordinary HTML in the layout, after the page, on a ground of its own; the last beat's words go up with the page to make room for it, so it is two or
  three short lines, and one slim one on a phone held on its side (`example-world.md` has it).
- A form that sends somewhere, or a plain address to write to. A button that does nothing is a fault to tell the owner about.

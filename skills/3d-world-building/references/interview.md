# The interview

The world is built out of the subject: a real place, a product, a career, the things someone
works with. So the first job is to collect that material, and to find out what the site is for.
Nothing is designed until the brief at the end of this file has a yes.

Ask for the sources first. They answer most questions better than the owner can from memory, and
reading them first means the questions you do ask are specific. Then ask in short rounds, four
questions at most (use the question tool where there is one), never as one long form.

## 1. Ask for the sources

Ask for whichever of these exist. One is enough to start. The first message asks only for
sources, and says that a few short questions will follow once they have been read.

| Source | How to get it | What to take from it |
|---|---|---|
| The current or previous website | A link. Read every page, and look at it at desktop and phone width. | Structure, copy worth keeping, facts, palette, marks, type, and what they dislike about it |
| A CV or résumé | A PDF or document, read in full | The timeline (roles and dates), projects, skills, numbers |
| A LinkedIn profile | It cannot be read without signing in. Ask for the profile's own export (More, then Save to PDF) or pasted text. Reading it in the owner's signed-in browser is possible with their say-so, read only. | The same as a CV, plus recommendations and the headline they chose for themselves |
| Product details | The pitch deck, docs, a README or repository, the pricing page, screenshots, a demo video | What it does, for whom, the steps of how it works, the proof |
| The place itself, where there is one | Photographs, a floor plan, a map, a walk-through video, the address | What is there, how a visitor moves through it, its materials and colours, its light |
| Brand material | Logo files, colours, fonts, a brand guide or design system, photographs | What must be kept exactly, what pairs with what, and what is free to design |
| The owner's own idea of the site | A storyboard, sketches, a moodboard, a paragraph describing it | The direction itself: it leads, and the concept stage offers variations of it (`owner-material.md`) |
| 3D models | GLB or glTF files (ask for an export from CAD, Blender or a scan if that is all there is), with what each is and whether it may be shown | The likeness code cannot give: inspected, made small and placed as `owner-material.md` says |
| The code of featured projects | Read only, where the owner offers it | The real parts of each system, for case-study diagrams |
| Sites they love or hate | Links, with a word on why | The bar, and what to stay away from |

While reading, keep a list of **facts with where each came from**. A fact from no source is
marked "to confirm" and asked about. Where two sources disagree (a CV and a profile often do on
dates), ask; do not pick one.

Read `owner-material.md` before using any of it: what to keep exactly, how to make files small
without changing them, and how they go into the page and the world.

Treat what is handed over with care. Repositories are read only. Secrets, keys and `.env` files
are never copied, printed or sent anywhere. The owner's name, email and project details stay out
of requests to outside services unless they ask for that.

## 2. Ask what the sources cannot say

For any subject:

- Who is the visitor, and what should they do at the end: hire, book, visit, sign up, buy?
- The one line a visitor should leave with.
- What must not appear: unreleased work, client and supplier names, personal contact details,
  a face, numbers under an agreement. Ask this outright. It is rarely volunteered.
- How people get in touch: a form only, an address, a calendar link.
- Which pages are needed, and whether an existing domain, repository and host are in place.
- Which devices matter most, and any date it must be ready by.

For a person (a portfolio):

- What runs through the career. What do they bring together that others do not?
- Three to six projects to feature, and what each one proves.
- The chapters of the story, and what they want more of next (consulting, a role, clients).
- The things that stand for them: tools, places, materials, pastimes. These become the objects
  of the world, so ask for more than seems needed.

For a product:

- What it does in a sentence, and who it is for.
- The visitor's before and after.
- The three to five steps of how it works. These become beats of the home ride.
- The proof (numbers, customers, quotes), and whether each may be shown.
- Whether screenshots may show real customer data, or must be staged.
- What about it is physical, and what is abstract. Data moving between systems needs a place
  where movement can be seen; a thing that exists can simply be drawn.

For a place (a shop, a venue, a building, a landscape):

- The way a visitor really moves through it, from arrival to the thing they came for.
- What must be recognisable, and what may be simplified.
- The hour and the season it should be seen in.

For a company or a studio:

- What it makes and for whom, its products or projects, and which of them are public.
- The rules it works by, which make good small scenes.

## 3. Ask about the world and the look, lightly

These are better drawn out by showing options than by asking, so ask only enough to aim the
first options:

- **The world.** Is there a place they already picture? If so, it is the direction: ask for a
  sketch or a storyboard, and what must not be lost from it. If not, offer two or three kinds from
  `world-ideas.md` in a sentence each and ask which is nearest. Take "none of these" as a
  useful answer.
- **The palette.** Are there brand colours that must be kept, and which may sit on which? If not: three words for the mood,
  colours they would never use, and dark, light or moving from one to the other.
- **How real.** Clean and stylised, illustrated, or as close to the real thing as can be had.
  (The last may need models and photographs, and costs more to run.)
- **Who else decides.** A partner, a client, a committee. A palette has waited on a second vote
  before. And whether they want to choose at all: "you decide" is an answer (`owner-material.md`).

Do not settle the look here. The concept stage puts worlds and palettes on the page as real
options, with a recommendation, and that is where it is chosen (`world-design.md`).

## 4. Write the brief

Write it into the project (`docs/journey-brief.md` or the like) and get a yes before the concept
stage. It is the contract the copy is later checked against.

```markdown
# Journey brief: <subject>

## Who visits, and what they should do
## The line they should leave with
## Facts
Timeline, projects, numbers. Each with its source. Unsourced ones under "to confirm".
## Must not appear
## How people get in touch
## Pages
## Devices that matter, and any date
## What was handed over
One row a thing: what it is, what it is for, what is kept exactly, what may change, its source
and rights (the table in `owner-material.md`).
## Brand
What must be kept (colours and their pairings, type, marks, voice, photographs), and what is
free to design.
## World seeds
The owner's own idea of the world if they have one, panel by panel. The real place if there is one; otherwise objects, places and metaphors that belong to this
subject. The kind of world they leaned toward.
## Look
Mood words, colours ruled out, dark or light, how real.
## Open questions
```

## Things owners say later that belong in the brief

These came up in review rather than in the interview on earlier builds. Ask early:

- Whether the site may show a face on the first screen.
- Whether case-study diagrams may show how third parties are connected, or must keep them
  generic.
- Whether the same copy must also serve search engines and AI assistants (it usually must: plan
  for metadata, structured data, a sitemap and `llms.txt` from the start).
- Whether anything about an earlier site of theirs is to be kept out on purpose. An owner may
  want a new site to look nothing like their last.

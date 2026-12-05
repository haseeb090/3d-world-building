import { asset } from "../asset"
import "./film.css"

// A film page's first frame, as a real <img> in the page the server sends: it is the largest
// thing on the first screen, so the browser fetches it first and the page is whole before any
// script runs. Put it in the page's route file, beside the page (app/(journey)/page.js):
//
//   <FilmPoster film={HOME.film} />
//   <HomeRoute />
//
// It stands behind the copy until the film's canvas has its first frame (FilmStage.js), which
// is laid out the same way (cover, at the film's focus), and then gives way to it.
export default function FilmPoster({ film }) {
  const at = ([x, y]) => `${x * 100}% ${y * 100}%`
  const focus = at(film.focus || [0.5, 0.5])
  // A tall window's poster is laid as FilmStage lays its set: at the top, whole (fit "top"), or
  // covering the window at its focus.
  const top = film.portrait?.fit === "top"
  const tall = { "--journey-focus-tall": top ? "50% 0%" : film.portrait?.focus ? at(film.portrait.focus) : focus, "--journey-fit-tall": top ? "contain" : "cover" }
  return (
    <picture>
      {film.portrait?.poster && <source media="(orientation: portrait)" srcSet={asset(film.portrait.poster)} />}
      <img className="journey-film-poster" src={asset(film.poster)} alt="" aria-hidden="true" fetchPriority="high" width={film.size[0]} height={film.size[1]} style={{ "--journey-focus": focus, ...tall }} />
    </picture>
  )
}

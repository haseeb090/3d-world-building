import FilmPoster from "@/components/journey/film/FilmPoster"
import { ABOUT } from "@/components/journey/journeys/about"
import AboutRoute from "@/components/journey/routes/AboutRoute"
import { ABOUT_COPY } from "@/components/journey/routes/copy"
import { createPageMetadata } from "@/data/site"

export const metadata = createPageMetadata({ title: ABOUT_COPY.intro.title, path: "/about" })

export default function AboutPage() {
  return (
    <>
      <FilmPoster film={ABOUT.film} />
      <AboutRoute />
    </>
  )
}

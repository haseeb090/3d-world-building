import FilmPoster from "@/components/journey/film/FilmPoster"
import { HOME } from "@/components/journey/journeys/home"
import HomeRoute from "@/components/journey/routes/HomeRoute"
import { createPageMetadata, site } from "@/data/site"

export const metadata = createPageMetadata({ title: site.name, path: "/" })

// A film page: the film's first frame is in the page the server sends, as its largest picture.
export default function Home() {
  return (
    <>
      <FilmPoster film={HOME.film} />
      <HomeRoute />
    </>
  )
}

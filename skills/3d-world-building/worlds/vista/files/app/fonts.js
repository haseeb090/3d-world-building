import { Spectral } from "next/font/google"

// The site's one family, downloaded when it is built and served with it: a book face drawn for the
// screen, whose lightest weight stands very large on a photograph without covering it.
const display = Spectral({ subsets: ["latin"], weight: ["200", "300"], variable: "--font-display" })
const body = Spectral({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

import { Italiana, Tenor_Sans } from "next/font/google"

// Hairlines and open curves, set very large: a cutter's hand on a pattern. The small words are in
// a plain face with the same calm width.
const display = Italiana({ weight: "400", subsets: ["latin"], variable: "--font-display" })
const body = Tenor_Sans({ weight: "400", subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

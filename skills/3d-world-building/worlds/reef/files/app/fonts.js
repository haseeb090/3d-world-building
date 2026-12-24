import { Hedvig_Letters_Sans, Hedvig_Letters_Serif } from "next/font/google"

// A serif with swelling, water-worn strokes, and its own sans for reading.
const display = Hedvig_Letters_Serif({ subsets: ["latin"], variable: "--font-display" })
const body = Hedvig_Letters_Sans({ subsets: ["latin"], weight: "400", variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

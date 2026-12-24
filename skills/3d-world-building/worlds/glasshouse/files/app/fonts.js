import { Alegreya, Young_Serif } from "next/font/google"

// A heavy old-style roman, as cut for the title of a plate in a book of plants, and the lively book
// face its caption is set in.
const display = Young_Serif({ subsets: ["latin"], weight: "400", variable: "--font-display" })
const body = Alegreya({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

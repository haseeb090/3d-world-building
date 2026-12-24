import { DM_Sans, Gloock } from "next/font/google"

// A heavy roman with hairline serifs, as a sign painter would put it on the glass, and a plain sans
// for everything read at length.
const display = Gloock({ subsets: ["latin"], weight: "400", variable: "--font-display" })
const body = DM_Sans({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

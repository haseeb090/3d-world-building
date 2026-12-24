import { Barlow, Smooch_Sans } from "next/font/google"

// Tall letters of one thin stroke, like tube bent to a line of words, over a plain face made for
// signs beside a road.
const display = Smooch_Sans({ subsets: ["latin"], variable: "--font-display" })
const body = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

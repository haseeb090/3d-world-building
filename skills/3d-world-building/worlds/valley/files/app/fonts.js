import { National_Park, Source_Serif_4 } from "next/font/google"

// The lettering of trail signs, cut into timber with a router; and a book face for reading.
const display = National_Park({ subsets: ["latin"], variable: "--font-display" })
const body = Source_Serif_4({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

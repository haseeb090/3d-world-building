import { Savate, Work_Sans } from "next/font/google"

// Titles in a face whose strokes are heavy where others are thin, as on the sleeves of its time; the
// words in a plain one beside it.
const display = Savate({ subsets: ["latin"], variable: "--font-display", adjustFontFallback: false })
const body = Work_Sans({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

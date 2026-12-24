import { Newsreader } from "next/font/google"

// One family for the whole page, drawn for reading at length: its italic, set large as the head of a
// page is, and its roman for the text. (The optical sizes make the large one finer.)
const display = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-display" })
const body = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

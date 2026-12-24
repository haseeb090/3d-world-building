import { Familjen_Grotesk, Martian_Mono } from "next/font/google"

// A plain grotesque with a few odd corners for the large words, and for the small ones a monospace as
// wide and even as the print on a board.
const display = Familjen_Grotesk({ subsets: ["latin"], variable: "--font-display" })
const small = Martian_Mono({ subsets: ["latin"], variable: "--font-small", axes: ["wdth"] })

export const fonts = `${display.variable} ${small.variable}`

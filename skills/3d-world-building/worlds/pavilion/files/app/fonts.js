import { Mona_Sans } from "next/font/google"

// A grotesque with a width axis: narrowed for the titles, so that one line runs the length of the house, and at
// its own width for the captions.
const display = Mona_Sans({ subsets: ["latin"], variable: "--font-display", axes: ["wdth"] })

export const fonts = display.variable

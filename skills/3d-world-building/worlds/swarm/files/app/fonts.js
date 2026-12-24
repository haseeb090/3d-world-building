import { Figtree, Unbounded } from "next/font/google"

// Wide and round, set light and small, as if drawn with one thin beam; and a plain face to read.
const display = Unbounded({ subsets: ["latin"], variable: "--font-display" })
const body = Figtree({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

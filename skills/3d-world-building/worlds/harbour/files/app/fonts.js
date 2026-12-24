import { Barlow, Barlow_Condensed } from "next/font/google"

// The site's own two families, downloaded when it is built and served with it. The theme (theme.js)
// says which each is for: the letters on a boat's bow for what is said large, its plain sister for
// what is read.
const display = Barlow_Condensed({ subsets: ["latin"], weight: ["600", "800"], variable: "--font-display" })
const body = Barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

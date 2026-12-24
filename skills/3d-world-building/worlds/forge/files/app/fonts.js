import { League_Gothic, Sofia_Sans_Semi_Condensed } from "next/font/google"

// Letters as narrow and as heavy as bars of stock, and a plain narrow face to read beside them.
const display = League_Gothic({ subsets: ["latin"], variable: "--font-display" })
const body = Sofia_Sans_Semi_Condensed({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

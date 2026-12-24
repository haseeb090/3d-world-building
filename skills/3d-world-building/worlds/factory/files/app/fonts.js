import { Saira, Saira_Extra_Condensed } from "next/font/google"

// One family at two widths: narrow and very large, as it would be sprayed through a stencil, and
// plain beside it.
const display = Saira_Extra_Condensed({ subsets: ["latin"], weight: ["800"], variable: "--font-display" })
const body = Saira({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

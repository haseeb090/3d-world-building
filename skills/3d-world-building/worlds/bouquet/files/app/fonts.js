import { Corben, Work_Sans } from "next/font/google"

// Round-shouldered and a little old, like the lettering on a packet of seeds. The prices are chalked in it too.
const display = Corben({ subsets: ["latin"], weight: "400", variable: "--font-display" })
const body = Work_Sans({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

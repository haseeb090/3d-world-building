import { Cabin, Josefin_Sans } from "next/font/google"

// The lettering of the railway posters of the 1930s, drawn with rule and compass; and a plain,
// warm face of the same years for reading.
const display = Josefin_Sans({ subsets: ["latin"], variable: "--font-display" })
const body = Cabin({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

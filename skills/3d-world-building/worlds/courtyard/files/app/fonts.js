import { Kaisei_Opti, Kaisei_Tokumin } from "next/font/google"

// Two cuts of one brush-made serif: the heavy one for a few words at a time, the quiet one to read.
const display = Kaisei_Tokumin({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-display" })
const body = Kaisei_Opti({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

import { Libre_Caslon_Text, Rokkitt } from "next/font/google"

// The slab the wooden letters are cut from (components/journey/world/type.js has its outlines), and
// the book face a printer would set beside it.
const display = Rokkitt({ subsets: ["latin"], variable: "--font-display" })
const body = Libre_Caslon_Text({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

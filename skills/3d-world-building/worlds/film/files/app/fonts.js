import { DM_Serif_Display, DM_Serif_Text } from "next/font/google"

// A playbill is set in one face: its large cut for the titles, its text cut for the lines under them.
const display = DM_Serif_Display({ subsets: ["latin"], weight: "400", variable: "--font-display" })
const body = DM_Serif_Text({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

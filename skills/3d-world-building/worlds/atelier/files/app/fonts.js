import { Libre_Caslon_Display, Libre_Caslon_Text } from "next/font/google"

// Caslon, as a tailor's card has it: the display cut for the words that are looked at, and the text
// cut for those that are read.
const display = Libre_Caslon_Display({ subsets: ["latin"], weight: "400", variable: "--font-display" })
const body = Libre_Caslon_Text({ subsets: ["latin"], weight: ["400", "700"], style: ["normal", "italic"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

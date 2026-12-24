import { Playfair } from "next/font/google"

// Hairlines and quiet stems, cut finer the larger it is set: the lettering of a perfumer's label.
const display = Playfair({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-display" })

export const fonts = display.variable

import { Bricolage_Grotesque } from "next/font/google"

// Big and friendly, cut with odd sharp notches: a face that looks as if it was made with a knife.
const display = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-display", axes: ["opsz", "wdth"] })

export const fonts = display.variable

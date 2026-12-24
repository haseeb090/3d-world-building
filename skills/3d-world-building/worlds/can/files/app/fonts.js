import { M_PLUS_Rounded_1c } from "next/font/google"

// Round, heavy and friendly: the letters of the label, the set and the page are one voice.
const round = M_PLUS_Rounded_1c({ subsets: ["latin"], weight: ["500", "800", "900"], variable: "--font-round" })

export const fonts = round.variable

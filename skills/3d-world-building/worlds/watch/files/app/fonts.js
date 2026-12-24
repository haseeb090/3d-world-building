import { EB_Garamond, IM_Fell_Double_Pica } from "next/font/google"

// The letters of the time: cast by hand in the 1670s, uneven as the watch's own engraving is.
const display = IM_Fell_Double_Pica({ subsets: ["latin"], weight: "400", style: ["normal", "italic"], variable: "--font-display" })
const body = EB_Garamond({ subsets: ["latin"], style: ["normal", "italic"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

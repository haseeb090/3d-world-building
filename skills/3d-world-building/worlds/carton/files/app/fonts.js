import { Alegreya_Sans, Cormorant_Garamond } from "next/font/google"

// The face of the print on the board, large, and a plain warm one to read by.
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600"], style: ["normal", "italic"], variable: "--font-cormorant" })
const alegreya = Alegreya_Sans({ subsets: ["latin"], weight: ["400", "500", "700"], variable: "--font-alegreya" })

export const fonts = `${cormorant.variable} ${alegreya.variable}`

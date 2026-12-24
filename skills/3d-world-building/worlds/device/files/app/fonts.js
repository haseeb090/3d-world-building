import { Manrope } from "next/font/google"

// One family, for the page and for the app on the phone's screen.
const face = Manrope({ subsets: ["latin"], variable: "--font-neap" })

export const fonts = face.variable

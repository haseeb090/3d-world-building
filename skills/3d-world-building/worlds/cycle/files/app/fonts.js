import { Big_Shoulders, Hanken_Grotesk } from "next/font/google"

const display = Big_Shoulders({ subsets: ["latin"], variable: "--font-display", weight: ["800"] })
const body = Hanken_Grotesk({ subsets: ["latin"], variable: "--font-body" })
export const fonts = `${display.variable} ${body.variable}`

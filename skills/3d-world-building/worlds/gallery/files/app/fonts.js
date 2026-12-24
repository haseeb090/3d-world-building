import { Schibsted_Grotesk, Syne } from "next/font/google"

// Syne was drawn for an art centre near Paris: wide, plain and a little odd, it holds a wall by itself. The
// labels beside the works are in a quieter grotesque.
const display = Syne({ subsets: ["latin"], variable: "--font-display" })
const body = Schibsted_Grotesk({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

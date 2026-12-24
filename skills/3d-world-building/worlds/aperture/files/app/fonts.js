import { Jost } from "next/font/google"

// A face drawn with a compass, set light: circles and straight lines, like the thing it names.
const display = Jost({ subsets: ["latin"], variable: "--font-display" })

export const fonts = display.variable

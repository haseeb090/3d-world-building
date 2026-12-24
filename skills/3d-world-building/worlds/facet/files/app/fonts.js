import { Marcellus } from "next/font/google"

const display = Marcellus({ subsets: ["latin"], weight: "400", variable: "--font-display" })

export const fonts = display.variable

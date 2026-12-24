import { Josefin_Sans, Limelight } from "next/font/google"

// Limelight is the lettering of a title card of the nineteen thirties; Josefin Sans the plain
// geometric hand that was set under it.
const display = Limelight({ subsets: ["latin"], weight: "400", variable: "--font-display" })
const body = Josefin_Sans({ subsets: ["latin"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

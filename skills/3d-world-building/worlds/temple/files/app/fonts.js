import { Shippori_Mincho } from "next/font/google"

// A Mincho, the book face of Japanese printing: upright, narrow in its joins, with a brush still
// felt in the ends of its strokes. Large for the titles, a heavier weight for reading.
const display = Shippori_Mincho({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-display" })
const body = Shippori_Mincho({ subsets: ["latin"], weight: ["500", "700"], variable: "--font-body" })

export const fonts = `${display.variable} ${body.variable}`

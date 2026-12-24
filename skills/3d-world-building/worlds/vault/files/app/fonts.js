import { Red_Hat_Display } from "next/font/google"

// Plain, broad and level: letters that look cut from plate.
const display = Red_Hat_Display({ subsets: ["latin"], variable: "--font-display" })

export const fonts = display.variable

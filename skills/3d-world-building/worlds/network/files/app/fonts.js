import { Red_Hat_Mono, Sora } from "next/font/google"

// A wide, light face for what is read, and a round-cornered typewriter for the small words.
const display = Sora({ subsets: ["latin"], variable: "--font-display" })
const note = Red_Hat_Mono({ subsets: ["latin"], variable: "--font-note" })

export const fonts = `${display.variable} ${note.variable}`

import { Host_Grotesk } from "next/font/google"

// One light, exact grotesque for everything, as small as it reads.
const display = Host_Grotesk({ subsets: ["latin"], variable: "--font-display" })

export const fonts = display.variable

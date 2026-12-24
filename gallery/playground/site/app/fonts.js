import { Familjen_Grotesk } from "next/font/google"

// The playground's one typeface, in place of the can's. The can's theme, which this page keeps,
// asks for it by this name.
const face = Familjen_Grotesk({ subsets: ["latin"], variable: "--font-round" })

export const fonts = face.variable

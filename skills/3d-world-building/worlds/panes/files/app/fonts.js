import { Instrument_Sans } from "next/font/google"

// A plain, slightly narrow face with one or two sharp corners: the lettering of a good interface. The
// type on the glass is set in it too (panes/prints.js).
const display = Instrument_Sans({ subsets: ["latin"], variable: "--font-display" })

export const fonts = display.variable

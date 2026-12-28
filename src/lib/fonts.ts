import { IBM_Plex_Mono } from "next/font/google"
import localFont from "next/font/local"

// The face of the home page and the talks list.
export const plexMono = IBM_Plex_Mono({ weight: ["400", "500"], subsets: ["latin"], display: "swap" })

// The faces of the glass pages (about): Space Mono for the words, Doto, a face made of dots, for the title.
// Both are open fonts (OFL), cut down to the characters the site uses. Doto is fixed at its heaviest, roundest setting.
export const spaceMono = localFont({
  src: [
    { path: "../fonts/space-mono-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/space-mono-700.woff2", weight: "700", style: "normal" },
  ],
  display: "swap",
  variable: "--font-space",
})
export const doto = localFont({ src: "../fonts/doto-900.woff2", weight: "900", display: "block", variable: "--font-doto" })

import { Anton, Bungee, Caveat, Monoton, Orbitron, Pacifico, Playfair_Display } from "next/font/google";

/**
 * The extra fonts an event's title can use (the pixel ones are loaded for the
 * whole app in app/layout.tsx). Not preloaded: a page only downloads a font
 * when a title on it uses it. The names match FONTS in src/lib/event-style.ts.
 */
const classic = Playfair_Display({ subsets: ["latin"], weight: ["700"], variable: "--font-ev-classic", display: "swap", preload: false });
const fancy = Pacifico({ subsets: ["latin"], weight: "400", variable: "--font-ev-fancy", display: "swap", preload: false });
const eclectic = Bungee({ subsets: ["latin"], weight: "400", variable: "--font-ev-eclectic", display: "swap", preload: false });
const digital = Orbitron({ subsets: ["latin"], weight: ["700"], variable: "--font-ev-digital", display: "swap", preload: false });
const hand = Caveat({ subsets: ["latin"], weight: ["700"], variable: "--font-ev-hand", display: "swap", preload: false });
const bold = Anton({ subsets: ["latin"], weight: "400", variable: "--font-ev-bold", display: "swap", preload: false });
const groovy = Monoton({ subsets: ["latin"], weight: "400", variable: "--font-ev-groovy", display: "swap", preload: false });

/** Put on an element to make the title fonts available inside it. */
export const EVENT_FONT_VARIABLES = [classic, fancy, eclectic, digital, hand, bold, groovy].map((font) => font.variable).join(" ");

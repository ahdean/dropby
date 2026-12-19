/**
 * Wisdom Cards: a fuller explanation for each card, by card id, shown under
 * “📖 More about this” once it's answered. Not the answer again, but what
 * fills in the topic round it: how it works, where it came from, what it
 * connects to, a famous example, a common mix-up. Kept apart from the cards
 * (wisdom.ts) and loaded only by the card screen when a round starts, so the
 * rest of the game doesn't carry it. (Cards with their own `more` keep it.)
 */
import { MORE as P01 } from "./p01";
import { MORE as P02 } from "./p02";
import { MORE as P03 } from "./p03";
import { MORE as P04 } from "./p04";
import { MORE as P05 } from "./p05";
import { MORE as P06 } from "./p06";
import { MORE as P07 } from "./p07";
import { MORE as P08 } from "./p08";
import { MORE as P09 } from "./p09";
import { MORE as P10 } from "./p10";
import { MORE as P11 } from "./p11";
import { MORE as P12 } from "./p12";
import { MORE as P13 } from "./p13";
import { MORE as P14 } from "./p14";
import { MORE as P15 } from "./p15";
import { MORE as P16 } from "./p16";
import { MORE as P17 } from "./p17";
import { MORE as P18 } from "./p18";
import { MORE as P19 } from "./p19";
import { MORE as P20 } from "./p20";
import { MORE as P21 } from "./p21";
import { MORE as P22 } from "./p22";
import { MORE as P23 } from "./p23";
import { MORE as P24 } from "./p24";
import { MORE as P25 } from "./p25";
import { MORE as P26 } from "./p26";
import { MORE as P27 } from "./p27";
import { MORE as P28 } from "./p28";
import { MORE as P29 } from "./p29";

export const CARD_MORE: Record<string, string> = {
  ...P01, ...P02, ...P03, ...P04, ...P05, ...P06, ...P07, ...P08, ...P09, ...P10, ...P11, ...P12, ...P13, ...P14, ...P15, ...P16, ...P17, ...P18, ...P19, ...P20, ...P21, ...P22, ...P23, ...P24, ...P25, ...P26, ...P27, ...P28, ...P29,
};

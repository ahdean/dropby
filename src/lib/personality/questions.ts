/**
 * The questions the owl and the alpaca ask (one at a time, when they pop up
 * in an adventure). Each question has an id that never changes, so answers
 * stay meaningful if questions are added or reworded.
 *
 * - The owl: philosophy and dilemmas, for the alignment chart. Each answer
 *   leans lawful (+1) or chaotic (−1), and good (+1) or evil (−1).
 * - The alpaca: two kinds. Either/or questions for the four letters of a
 *   Myers-Briggs-style type (E/I, S/N, T/F, J/P), and statements for the
 *   Enneagram (how much each sounds like you).
 *
 * These are written for wheet, for fun: not the official tests.
 */

export interface OwlQuestion {
  id: string;
  text: string;
  /** Each answer: words, and its lean [lawful–chaotic, good–evil], each −1 to 1. */
  options: { text: string; law: number; good: number }[];
}

export type Axis = "EI" | "SN" | "TF" | "JP";
export type Letter = "E" | "I" | "S" | "N" | "T" | "F" | "J" | "P";

export interface TypeQuestion {
  id: string;
  axis: Axis;
  text: string;
  /** Two answers, each pointing to one letter of the axis. */
  options: [{ text: string; letter: Letter }, { text: string; letter: Letter }];
}

export type EnneaType = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;

export interface EnneaStatement {
  id: string;
  type: EnneaType;
  text: string;
}

const o = (text: string, law: number, good: number) => ({ text, law, good });

export const OWL_QUESTIONS: OwlQuestion[] = [
  {
    id: "trolley",
    text: "A runaway cart will hit five people. You could pull a lever to send it towards one person instead. Do you?",
    options: [o("Pull it: saving five is worth it.", 0, 1), o("Leave it. I won't choose who dies.", 1, 0), o("Shout, wave, jump on it: anything, rules or not.", -1, 1), o("Walk on. Not my problem.", 0, -1)],
  },
  {
    id: "door",
    text: "A frightened friend is hiding in your home. A man with a knife knocks and asks where they are. Is it wrong to lie?",
    options: [o("I'd lie without a second thought.", -0.5, 1), o("Lying is wrong, so I'd refuse to answer at all.", 1, 1), o("A lie is a lie. I'd tell the truth.", 1, -0.5), o("I'd see what he'd pay me.", -0.5, -1)],
  },
  {
    id: "ring",
    text: "You find a ring that makes you invisible. Nobody would ever know what you did. What happens next?",
    options: [o("I help people in secret.", -0.5, 1), o("I put it away. Being good shouldn't depend on being watched.", 1, 0.5), o("Free cake from every bakery, forever.", -1, -0.5), o("I finally get even with a few people.", -0.5, -1)],
  },
  {
    id: "robin",
    text: "Is it right to steal from the rich to feed the poor?",
    options: [o("Yes, if people are going hungry.", -1, 1), o("No. Change the laws instead.", 1, 0.5), o("Stealing is stealing.", 1, 0), o("Only if I get a cut.", -0.5, -1)],
  },
  {
    id: "promise",
    text: "You promised to help a friend move house, then got invited to something wonderful on the same day.",
    options: [o("A promise is a promise. I help.", 1, 0.5), o("I find someone to take my place, and go.", 0, 0), o("I go. Plans change.", -1, -0.5), o("I help, then bring them along to the fun after.", 0, 1)],
  },
  {
    id: "unjust",
    text: "A law is unjust. Should you break it?",
    options: [o("Yes, openly, and accept the punishment.", 0, 1), o("Yes, quietly, when nobody's looking.", -1, 0), o("No. Work to change it the proper way.", 1, 0.5), o("Laws are laws. 'Unjust' is just an opinion.", 1, -0.5)],
  },
  {
    id: "nature",
    text: "If there were no laws at all, people would be…",
    options: [o("…mostly kind, honestly.", -1, 0.5), o("…at each other's throats. That's why we need rules.", 1, 0), o("…free at last.", -1, 0), o("…easy to take advantage of.", 0, -1)],
  },
  {
    id: "means",
    text: "Would you do something wrong now, to make the world much better later?",
    options: [o("Yes. Results are what matter.", -0.5, 0.5), o("No. How you get there matters too.", 1, 0.5), o("Depends what's in it for me.", 0, -1), o("I'd find a third way nobody's thought of.", -0.5, 0.5)],
  },
  {
    id: "cheat",
    text: "Your best friend cheated in a contest and won. The runner-up was robbed. What do you do?",
    options: [o("Tell the judges.", 1, 0.5), o("Talk to my friend, and let them put it right.", 0, 1), o("Keep quiet. Friends come first.", -0.5, 0), o("Ask for half the prize.", -0.5, -1)],
  },
  {
    id: "wallet",
    text: "You find a wallet stuffed with money, and the owner's address inside.",
    options: [o("I take it back to them, every coin.", 0.5, 1), o("I hand it in and let the proper people deal with it.", 1, 0.5), o("I return it, minus a little finder's fee.", 0, -0.5), o("Finders keepers.", -0.5, -1)],
  },
  {
    id: "tradition",
    text: "Is a tradition worth keeping just because it's old?",
    options: [o("Yes. Traditions hold us together.", 1, 0), o("Only if it's still kind.", 0, 0.5), o("No. Question everything.", -1, 0), o("Only the ones that suit me.", -0.5, -0.5)],
  },
  {
    id: "fate",
    text: "Is the future already written?",
    options: [o("Yes, and there's comfort in that.", 1, 0), o("No. We write it ourselves.", -1, 0), o("A bit of both.", 0, 0), o("If it is, I'll rewrite it.", -1, 0)],
  },
  {
    id: "machine",
    text: "A machine could give you a perfect, happy life in a dream, forever. Do you plug in?",
    options: [o("No. Real life, with real people, is what matters.", 0.5, 0.5), o("Yes, please.", -0.5, -0.5), o("Only if everyone else could too.", 0, 0.5), o("Yes, and I'd keep it for myself.", 0, -1)],
  },
  {
    id: "lifeboat",
    text: "A lifeboat holds ten. Twelve people are in the water. What now?",
    options: [o("Draw lots: fair for everyone.", 1, 0.5), o("I give up my own place.", 0, 1), o("The strongest swim for it.", -0.5, -0.5), o("I keep my seat and look away.", 0, -1)],
  },
  {
    id: "punish",
    text: "What's the point of punishing someone who did wrong?",
    options: [o("To make things right for the people they hurt.", 0, 1), o("Wrong must be answered: that's the rule.", 1, 0), o("To scare everyone else into line.", 0.5, -0.5), o("Usually there isn't one. Forgive and move on.", -1, 0.5)],
  },
  {
    id: "city",
    text: "You're put in charge of a city. What matters most?",
    options: [o("Order and safety.", 1, 0), o("Freedom, even if it gets messy.", -1, 0), o("That nobody goes hungry.", 0, 1), o("That I stay in charge.", 0.5, -1)],
  },
  {
    id: "painting",
    text: "A friend asks if you like their (honestly terrible) painting.",
    options: [o("The truth, kindly.", 0.5, 0.5), o("“I love it!” (I don't.)", -0.5, 0.5), o("“It's terrible.”", 0.5, -0.5), o("Depends whether I need a favour from them.", -0.5, -1)],
  },
  {
    id: "orchard",
    text: "Everyone picks a little from a shared orchard. If everyone took more, it would die. You…",
    options: [o("…take my fair share and no more.", 1, 0.5), o("…take less, and plant a tree.", 0, 1), o("…take more before the others do.", -0.5, -1), o("…ignore the rules. They're silly anyway.", -1, 0)],
  },
  {
    id: "orders",
    text: "A soldier is ordered to do something cruel. Should they obey?",
    options: [o("No. Some orders must be refused.", -0.5, 1), o("Yes. Orders are orders.", 1, -1), o("Obey, and report it afterwards.", 1, 0), o("Slip away and look after themselves.", -1, -0.5)],
  },
  {
    id: "pond",
    text: "You'd ruin your new shoes to save a child drowning in a pond. So should you also give money to save children far away?",
    options: [o("Yes. Distance doesn't change anything.", 0, 1), o("The pond, yes. Far away is different.", 0.5, 0), o("Those shoes were expensive…", 0, -1), o("I'd save the child, then sue the pond's owner.", 0.5, -0.5)],
  },
  {
    id: "revenge",
    text: "Someone wronged you badly and got away with it.",
    options: [o("Let it go. Hate mostly hurts the hater.", 0, 1), o("Take them to court.", 1, 0), o("Get even, my own way.", -1, -0.5), o("Make them pay, and enjoy it.", -0.5, -1)],
  },
  {
    id: "boardgame",
    text: "Playing a board game, you spot a way to bend the rules.",
    options: [o("Point it out, so we can fix the rules.", 1, 0.5), o("Use it. Rules are made to be bent.", -1, 0), o("Use it, and crush everyone.", -0.5, -0.5), o("Invent a better game on the spot.", -1, 0.5)],
  },
  {
    id: "secret",
    text: "You know a secret that would hurt someone if it came out. Someone asks you about it straight out.",
    options: [o("I keep it. It's not mine to share.", 0.5, 0.5), o("I tell the truth when asked.", 1, -0.5), o("I drop a hint, for fun.", -0.5, -0.5), o("I tell whoever offers the most for it.", -0.5, -1)],
  },
  {
    id: "goodlife",
    text: "What makes a life well lived?",
    options: [o("Doing my duty, and doing it well.", 1, 0), o("Freedom and adventure.", -1, 0), o("Being kind to others.", 0, 1), o("Getting what I want.", 0, -1)],
  },
];

const t = (id: string, axis: Axis, text: string, a: [string, Letter], b: [string, Letter]): TypeQuestion => ({ id, axis, text, options: [{ text: a[0], letter: a[1] }, { text: b[0], letter: b[1] }] });

export const TYPE_QUESTIONS: TypeQuestion[] = [
  t("ei-week", "EI", "After a long week, you'd rather…", ["go out with friends", "E"], ["have a quiet night in", "I"]),
  t("ei-party", "EI", "At a party, you…", ["meet lots of new people", "E"], ["stick with a few you know", "I"]),
  t("ei-idea", "EI", "When you get an idea, you…", ["talk it through out loud", "E"], ["think it over on your own first", "I"]),
  t("ei-alone", "EI", "A whole day on your own sounds…", ["a bit lonely", "E"], ["lovely", "I"]),
  t("ei-group", "EI", "In a group project, you'd rather…", ["lead the discussion", "E"], ["do your part quietly and well", "I"]),
  t("ei-phone", "EI", "Someone you like calls. You…", ["pick up and chat", "E"], ["let it ring and text back", "I"]),
  t("ei-seen", "EI", "People would say you're…", ["outgoing", "E"], ["reserved", "I"]),
  t("ei-charge", "EI", "You recharge by…", ["being around people", "E"], ["being by yourself", "I"]),
  t("sn-trust", "SN", "You trust more…", ["what you can see and touch", "S"], ["your hunches", "N"]),
  t("sn-learn", "SN", "When learning something new, you like…", ["clear steps and examples", "S"], ["the big idea first", "N"]),
  t("sn-notice", "SN", "You tend to notice…", ["the details", "S"], ["patterns and possibilities", "N"]),
  t("sn-read", "SN", "You'd rather read…", ["a true story", "S"], ["a fantasy", "N"]),
  t("sn-directions", "SN", "Giving directions, you'd say…", ["“Left at the bakery, then two hundred steps”", "S"], ["“Head for the river, you'll see it”", "N"]),
  t("sn-interest", "SN", "You're more interested in…", ["what is", "S"], ["what could be", "N"]),
  t("sn-self", "SN", "You'd describe yourself as…", ["practical", "S"], ["imaginative", "N"]),
  t("sn-gadget", "SN", "With a new gadget, you…", ["learn how it works and use it", "S"], ["dream up other things it could do", "N"]),
  t("tf-problem", "TF", "When a friend has a problem, you first…", ["help them fix it", "T"], ["make sure they feel heard", "F"]),
  t("tf-decision", "TF", "A good decision is one that's…", ["logical and fair", "T"], ["kind to the people involved", "F"]),
  t("tf-thought", "TF", "You'd rather be thought of as…", ["clever", "T"], ["warm", "F"]),
  t("tf-argue", "TF", "In an argument, what matters more?", ["Getting to the truth", "T"], ["Keeping the peace", "F"]),
  t("tf-critic", "TF", "Criticism should be…", ["honest, even if it stings", "T"], ["gentle, so it actually helps", "F"]),
  t("tf-moved", "TF", "You're moved more by…", ["a clever argument", "T"], ["a touching story", "F"]),
  t("tf-captain", "TF", "Choosing a team captain, you'd pick…", ["the best player", "T"], ["the one everyone gets on with", "F"]),
  t("tf-rules", "TF", "Rules should be…", ["the same for everyone", "T"], ["bent for people's circumstances", "F"]),
  t("jp-room", "JP", "Your room is usually…", ["tidy", "J"], ["a creative mess", "P"]),
  t("jp-trip", "JP", "Before a trip, you…", ["plan every day", "J"], ["decide when you get there", "P"]),
  t("jp-deadline", "JP", "Deadlines are…", ["for meeting early", "J"], ["what finally gets you started", "P"]),
  t("jp-settled", "JP", "You'd rather…", ["have things settled", "J"], ["keep your options open", "P"]),
  t("jp-change", "JP", "A sudden change of plans makes you…", ["a bit grumpy", "J"], ["excited", "P"]),
  t("jp-list", "JP", "Your to-do list…", ["keeps you going", "J"], ["what to-do list?", "P"]),
  t("jp-shop", "JP", "When shopping, you…", ["know what you want", "J"], ["browse and see", "P"]),
  t("jp-work", "JP", "You like work that is…", ["finished and ticked off", "J"], ["fresh and always changing", "P"]),
];

const e = (id: string, type: EnneaType, text: string): EnneaStatement => ({ id, type, text });

export const ENNEA_STATEMENTS: EnneaStatement[] = [
  e("1-wrong", 1, "I notice what's wrong, and I want to fix it."),
  e("1-standards", 1, "I hold myself to high standards."),
  e("1-right", 1, "Doing things the right way matters a lot to me."),
  e("1-hard", 1, "I'm hard on myself when I make mistakes."),
  e("2-helping", 2, "I'm happiest when I'm helping someone."),
  e("2-needs", 2, "I often know what people need before they say it."),
  e("2-no", 2, "I find it hard to say no."),
  e("2-needed", 2, "I want to be loved and needed."),
  e("3-goals", 3, "I love setting goals and reaching them."),
  e("3-image", 3, "I care how I come across to others."),
  e("3-success", 3, "Being successful matters to me."),
  e("3-adapt", 3, "I can become whatever a situation needs."),
  e("4-deep", 4, "I feel things more deeply than most people."),
  e("4-myself", 4, "I want to be truly myself, not like everyone else."),
  e("4-beauty", 4, "I'm drawn to things that are beautiful and a little sad."),
  e("4-missing", 4, "I sometimes feel something is missing in my life."),
  e("5-understand", 5, "I'd rather understand something than rush into doing it."),
  e("5-time", 5, "I need plenty of time on my own to think."),
  e("5-know", 5, "I like knowing a great deal about a few things."),
  e("5-private", 5, "I keep my feelings to myself."),
  e("6-wrong", 6, "I think ahead about what could go wrong."),
  e("6-loyal", 6, "Loyalty matters enormously to me."),
  e("6-rely", 6, "I like to know who and what I can rely on."),
  e("6-question", 6, "I question people in charge before I trust them."),
  e("7-forward", 7, "I always have something fun to look forward to."),
  e("7-bored", 7, "I get bored easily."),
  e("7-light", 7, "I'd rather keep things light and positive."),
  e("7-new", 7, "I love trying new things."),
  e("8-straight", 8, "I say what I think, straight out."),
  e("8-protect", 8, "I stand up for people who can't stand up for themselves."),
  e("8-control", 8, "I don't like being told what to do."),
  e("8-charge", 8, "I'm at my best when I'm in charge."),
  e("9-peace", 9, "I go along with others to keep the peace."),
  e("9-easy", 9, "I'm easygoing and hard to upset."),
  e("9-sides", 9, "I can see everyone's side of things."),
  e("9-putoff", 9, "I sometimes put off what I need to do."),
];

/** How much an Enneagram statement sounds like you: the answers, and their weight. */
export const ENNEA_ANSWERS = [
  { text: "That's me!", weight: 2 },
  { text: "A bit", weight: 1 },
  { text: "Not really", weight: 0 },
];

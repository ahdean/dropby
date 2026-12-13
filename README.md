# wheet

(Formerly "dropby". The GitHub repository and the Vercel project still carry the old name; that's fine and changes nothing for users.)

A social availability calendar. Friends show when they're **free** and when they're **hosting**, and see each other's openings at a glance. It runs in the browser and installs to a phone's home screen like an app.

- **Blue = Free.** "I'm available." Friends see your face on a thin line under their own blocks over that time, and can chat about it.
- **Green = Join me.** "I'm hosting." Has an emoji, a page like a party invite, RSVPs and a chat.
- **Gold = Confirmed.** Someone said they're in. It's happening. Confirmed blocks stand out in every design: a richer gold, a thin dark-gold edge, a slow golden pulse and a glint that sweeps along now and then (only the edge with "reduce motion" on).

Built with Next.js (App Router), TypeScript, Tailwind, and Supabase (database, sign-in, file storage, live updates). Hosted on Vercel.

![The calendar: days down, hours across, with friends' avatars over the time they are free](docs/screenshots/calendar.png)

| A hosted event | On a phone |
| --- | --- |
| ![An event with RSVP and chat](docs/screenshots/event.png) | ![The same grid on a phone](docs/screenshots/phone.png) |

---

## Contents

1. [Going live, step by step](#going-live-step-by-step) (written for someone who is not a developer)
2. [Demo data](#demo-data)
3. [Running it on your own computer](#running-it-on-your-own-computer)
4. [Tests](#tests)
5. [How it works](#how-it-works)
6. [Where things are in the code](#where-things-are-in-the-code)
7. [Changing things](#changing-things)
8. [Security and privacy checklist](#security-and-privacy-checklist)
9. [Troubleshooting](#troubleshooting)

---

## Going live, step by step

You need three free accounts: **Supabase** (the database), **Vercel** (the hosting) and, when you want real text messages, **Twilio**. Do them in this order. Steps 1 and 2 get you a working site with a test sign-in code; step 4 switches on real texts.

> Menu names in these dashboards change now and then. If a name below doesn't match exactly, look for the closest one.

### Step 1: Supabase (about 15 minutes)

1. Go to [supabase.com](https://supabase.com), sign up, and click **New project**. Pick any name (for example `wheet`), set a database password (save it somewhere), and choose a region near your users. Wait for it to finish setting up.
2. **Create the database tables.** In the left menu open **SQL Editor**. For each file in this repository's [`supabase/migrations`](supabase/migrations) folder, **in order of the number at the start of its name** (`20261111000100_schema.sql` first):
   - open the file on GitHub, click **Raw**, select all and copy;
   - paste into a new query in the SQL Editor and click **Run**;
   - wait for "Success" before doing the next file.

   (Developers can instead run `npx supabase link` then `npm run db:push`.)
3. **Copy three values** for step 2. Open **Project Settings → API Keys** (the URL is also shown on the project's home page and under **Project Settings → Data API**):
   - **Project URL**, like `https://abcdefgh.supabase.co`. It ends at `.co`. Some pages show a longer version ending in `/rest/v1/`; either works, the app trims it.
   - **Publishable key**, starts with `sb_publishable_` (older projects: the `anon` key)
   - **Secret key**, starts with `sb_secret_` (older projects: the `service_role` key). Treat this like a password.
4. **Leave these settings at their defaults:**
   - **Authentication → Sign In / Providers → Email**: keep it **enabled**. wheet never sends email, but the test sign-in in step 3 relies on it internally.
   - **Authentication → Sessions**: leave "time-box" and "inactivity timeout" **off**, so people stay signed in.

### Step 2: Vercel (about 10 minutes)

1. Go to [vercel.com](https://vercel.com), sign up with your GitHub account, click **Add New → Project**, and import the `ahdean/dropby` repository. Vercel detects Next.js by itself; don't change the build settings.
2. Before clicking Deploy, open **Environment Variables** and add these five:

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | the Project URL from step 1 |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the Publishable key |
   | `SUPABASE_SECRET_KEY` | the Secret key |
   | `DEV_LOGIN_ENABLED` | `true` |
   | `DEV_LOGIN_CODE` | six digits of your choosing, e.g. `482913` |

3. Click **Deploy**. After a minute or two you get an address like `https://<project>-xxxx.vercel.app`.
4. Add one more environment variable, **`NEXT_PUBLIC_SITE_URL`**, set to that address (no slash at the end), then **Deployments → ⋯ → Redeploy**. Invite links use this address.
5. Back in Supabase, open **Authentication → URL Configuration** and set **Site URL** to the same address.

From now on, every change pushed to the `main` branch on GitHub is deployed automatically.

### Step 3: Try it (dev login)

Open your site. Enter any US mobile number, press **Text me a code**, and type your `DEV_LOGIN_CODE`. No text is sent, and the code is never shown on screen: only people you give it to can use it. You're in.

> **Dev login is a master key.** While `DEV_LOGIN_ENABLED` is `true`, anyone who knows (or guesses) the code can sign in as any phone number. Use it only for trying things out, don't put real private plans in, and switch it off in step 4.

> **Changing a setting in Vercel does nothing until you redeploy** (Deployments → ⋯ → Redeploy). This catches everyone once.

If something doesn't work, open `/setup/check` on your site: it lists what is configured and what isn't.

To fill the app with demo people and plans, see [Demo data](#demo-data).

### Step 4: Twilio, for real text messages

The simplest route is **Twilio Verify**: Twilio handles the sender numbers and US carrier registration for you.

1. Sign up at [twilio.com](https://www.twilio.com) and **upgrade the account** (add a payment method). A trial account can only text numbers you've verified by hand.
2. In the Twilio Console open **Verify → Services → Create new**. Name it `wheet` (the name appears in the text people receive), enable the **SMS** channel, and create it. Copy the **Service SID** (starts with `VA`).
3. From the Twilio Console home page copy your **Account SID** (starts with `AC`) and **Auth Token**.
4. In Supabase open **Authentication → Sign In / Providers → Phone**:
   - turn **Enable Phone provider** on;
   - **SMS provider**: `Twilio Verify`;
   - paste the Account SID, Auth Token, and Verify Service SID;
   - keep **Enable phone confirmations** on;
   - Save.
5. In Vercel set `DEV_LOGIN_ENABLED` to `false` and redeploy. (While dev login is on, no texts are sent at all, so this is what switches real texts on.)
6. On your site, sign in with your real number. If the code arrives and works, you're live.
7. If it doesn't, set `DEV_LOGIN_ENABLED` back to `true` and redeploy while you sort it out (see [Troubleshooting](#troubleshooting)).

Good to know:

- **Cost.** Twilio charges a few cents per verification. Set a spending alert in Twilio.
- **Abuse.** Bots sometimes hammer "send me a code" forms to run up SMS bills. Twilio Verify's Fraud Guard is on by default, and Supabase limits how often codes can be requested (**Authentication → Rate Limits**). Adding a CAPTCHA to the sign-in form is a sensible next step; it is not built yet.
- **Using a plain Twilio phone number instead of Verify** also works (choose `Twilio` as the provider and supply a Messaging Service SID), but US carriers then require "A2P 10DLC" registration, which takes days to weeks.
- **Test accounts, without texts.** In Supabase, **Authentication → Sign In / Providers → Phone** has **Test Phone Numbers and OTPs**: made-up numbers, each with a fixed code you choose, written as `12025550141=<code>,12025550142=<code>` (1 and the number, no + or spaces), and a **valid until** date. On the site, type the number, press **Text me a code** (not "Use a password instead": the code isn't a password) and type the code on the next screen; nothing is texted or charged. Handy for trying things as two people at once: one normal browser window and one private window. Keep the codes to yourself, since anyone with a number and its code can sign in as that test account.
- **People who signed up with dev login keep their accounts.** They are ordinary phone accounts; the same number with a texted code signs into the same account.

### Step 5 (later): your own domain (wheet.me)

Once the domain is bought (any registrar works, or buy it inside Vercel under **Domains**, which skips step 2):

1. In Vercel open your project → **Settings → Domains**, add `wheet.me`, and accept the suggestion to also add `www.wheet.me` redirecting to it.
2. Vercel then shows the DNS records to create at your registrar (usually an **A** record for `wheet.me` and a **CNAME** for `www`). Add them there and wait until Vercel shows **Valid Configuration** (minutes to a few hours).
3. In Vercel → **Settings → Environment Variables**, set `NEXT_PUBLIC_SITE_URL` to `https://wheet.me` (no slash at the end). This is the address put into invite links.
4. In Supabase → **Authentication → URL Configuration**, set **Site URL** to `https://wheet.me` and add `https://wheet.me/**` under **Redirect URLs**.
5. In Vercel → **Deployments**, open the newest one and choose **Redeploy** so the new address is built in.

The old `…vercel.app` address keeps working, so invite links already sent still open.

If you named the Twilio Verify service `dropby` in step 4, rename it to `wheet` in Twilio (**Verify → Services → your service → General settings**), since that name appears in the text people receive.

---

### Step 6 (optional): place suggestions and upcoming events

These switch on **Find a place near home** (real places for an activity, from Google Maps) and more **Events** in Ideas (concerts, games and shows from Ticketmaster and SeatGeek). Each is optional; without a key, that part says it isn't switched on and everything else works. Local San Francisco events from **Funcheap SF** and **DoTheBay** need no key at all: they appear by themselves for anyone whose Home is around San Francisco.

**Adding a key to Vercel** (the same for each): open [vercel.com](https://vercel.com), click the project, then **Settings → Environment Variables**. Type the name (for example `GOOGLE_MAPS_API_KEY`) under Key, paste the key under Value, leave all environments ticked, and click **Save**. A new setting only takes effect after a redeploy: **Deployments**, the ⋯ menu on the top one, **Redeploy**. Keys stay on the server; browsers never see them.

**Google Maps (places)**

1. Open [console.cloud.google.com](https://console.cloud.google.com), create a project (any name, e.g. "wheet"), and add a billing account when asked. New accounts start on a free trial with credit: during the trial Google can't charge your card unless you choose **Activate full account** yourself.
2. **☰ → APIs & Services → Library**, search for **Places API (New)** (the one that says "(New)"; not plain "Places API") and click **Enable**.
3. **☰ → APIs & Services → Credentials → + Create credentials → API key**, and copy the key.
4. Restrict the key (recommended): on the same Credentials page, click the key's **name** (or the ⋮ / pencil on its row → **Edit API key**). Under **Application restrictions** leave **None**. Under **API restrictions** choose **Restrict key**, open the **Select APIs** list, tick **Places API (New)**, click **OK**, then **Save** at the bottom. Only APIs enabled in the project appear in that list, so if it's missing, do step 2 first. It takes up to five minutes to apply.
5. In Vercel add `GOOGLE_MAPS_API_KEY` with the key, and redeploy.
6. In the app: **Profile → Places & events → Check services** says whether the key works, or what Google said is wrong.

**No surprise bill.** wheet's place search is a Google "Text Search Enterprise" request (it shows ratings and opening hours): the first 1,000 each month are free, then Google charges $35 per 1,000. wheet counts every search (finding Home on the map included) and **stops at 900 a month**, so it stays inside the free part whatever Google's settings say; searches start again on the 1st. The count is shown under Check services. To change the limit, set `GOOGLE_PLACES_MONTHLY_LIMIT` in Vercel (for example `0` to switch searching off). The cap needs the database file `20261129000100_service_usage.sql`; until it's run, wheet doesn't search at all. Two optional extra safety nets in Google's console:

- **A budget alert** (an email if spending ever appears): **☰ → Billing → Budgets & alerts → Create budget**, choose this project, set an amount such as $1, and keep the email alerts at 50%, 90% and 100%. (A budget only warns; it doesn't stop anything.)
- **A quota**: **☰ → APIs & Services → Enabled APIs & services → Places API (New) → Quotas & System Limits**. Find the row for Text Search requests per minute (type "SearchText" in the filter), tick it, click **Edit** (pencil), enter a lower number such as 10, and **Submit**. Places API (New) mostly has per-minute limits, not per-day ones, so this slows a runaway but doesn't cap a month; wheet's own cap is the one that does.

Google's terms don't allow keeping their results, so nothing from them is stored; the place's map spot for **Home** is remembered on each device for a month.

**Movies (TMDB)**

Free for an app like this (not run to make money; TMDB is credited in the app). At [themoviedb.org](https://www.themoviedb.org/signup) create an account and confirm the email, then open **Settings → API** ([themoviedb.org/settings/api](https://www.themoviedb.org/settings/api)), choose **Create → Developer**, accept the terms and fill in the short form (type of use: personal; application name: wheet; URL: your Vercel address). The page then shows an **API Key** and an **API Read Access Token**; either works. In Vercel add it as `TMDB_API_KEY` and redeploy. **Profile → Places & events → Check services** then says how many movies are in theaters. (Movies in theaters are for the US unless `TMDB_REGION` is set to another country's two-letter code.)

**Ticketmaster and SeatGeek (events)**

- Ticketmaster (free, about 5 minutes): at [developer.ticketmaster.com](https://developer.ticketmaster.com) click **Get your API key** (or Sign up), fill in the form and confirm the email they send. Signed in, open **My Apps** (top right). There is already an app with your name; open it and copy the **Consumer Key** (the Consumer Secret isn't needed). In Vercel add it as `TICKETMASTER_API_KEY`.
- SeatGeek (free): sign in to (or create) an ordinary SeatGeek account at [seatgeek.com](https://seatgeek.com), then open [seatgeek.com/account/develop](https://seatgeek.com/account/develop) and create a new app (name it "wheet"; any description). It shows a **Client ID** and a Client Secret; copy the **Client ID**. If the page asks you to apply for access instead, apply and wait for their email. In Vercel add it as `SEATGEEK_CLIENT_ID`.

Then redeploy. Either one is enough; with both, a show listed by both appears once.

**Funcheap SF and DoTheBay (local events, no key)**

wheet reads the same public day pages people see on [sf.funcheap.com](https://sf.funcheap.com) and [dothebay.com](https://dothebay.com) (both sites allow it in their robots.txt), for the coming week: the top ten events a day from each, in or near San Francisco (Oakland, Berkeley and other close cities included; the rest of the Bay Area left out). Each day's page is fetched at most once an hour, however many people look. If either site changes how its pages are built, its events simply stop appearing (the rest keeps working) until the reader in `src/lib/events-search.ts` is updated.

---

## Updating the database

Most updates to wheet only change the app, and Vercel deploys them by itself. Now and then a new feature needs a change to the database too. When that happens a new file appears in [`supabase/migrations`](supabase/migrations), and it has to be run once:

1. Open the new file on GitHub, click **Raw**, select all and copy.
2. In Supabase open **SQL Editor**, paste into a new query and click **Run**.

Files are numbered by date; run any you haven't run yet, oldest first. Running a file twice fails harmlessly with "already exists". Until a new file is run, the feature that needs it says so on screen and the rest of the app keeps working.

| File | Adds |
| --- | --- |
| `20261111000100` … `000500` | Everything the first version needs (step 1.2 above) |
| `20261114000100_direct_messages.sql` | Private messages between two people |
| `20261115000100_saved_places.sql` | Your own list of nicknamed places ("Home") for filling in an event's location |
| `20261126000100_pictures_and_hidden_places.sql` | Pictures on events, and crossing places out of "Used before" |
| `20261127000100_block_chats.sql` | A chat in every block (Free time too), one per week, plus private chats inside a block |
| `20261128000100_activities.sql` | Activities (with favourite spots), a type for each saved place, ideas on Free time and "I'm up for it" |
| `20261128000200_activity_sections.sql` | Each activity remembers its section (Food & drink, At home…) |
| `20261129000100_service_usage.sql` | A monthly cap on Google place searches (900 unless set), so there's no surprise bill |
| `20261130000100_adventures.sql` | Adventures: a game for two friends, its "What's happened" log and notifications |
| `20261201000100_adventures_start_right_away.sql` | Adventures start straight away, without the friend saying yes first (run after the one above) |
| `20261202000100_find_people.sql` | Finding people already on wheet by phone number or from your contacts, and requests to connect |
| `20261203000100_personality.sql` | The owl's and the alpaca's questions: each person's answers (alignment, type, Enneagram), private unless shared with adventure friends |
| `20261207000100_event_ideas.sql` | "Join me" events can carry options for friends to vote on, like the ideas on Free time (without it, the options show but friends can't vote yet) |

(Developers: `npm run db:push` applies whatever is pending.)

---

## Demo data

The seed script creates seven demo people with connections, two groups, and a couple of weeks of blocks, including a hosted event with RSVPs and chat.

It runs from a computer with [Node.js](https://nodejs.org) 20 or newer:

```bash
git clone https://github.com/ahdean/dropby.git
```

```bash
cd dropby
```

```bash
npm install
```

Create a file called `.env.local` (copy `.env.example`) containing your `NEXT_PUBLIC_SUPABASE_URL` and `SUPABASE_SECRET_KEY`, then:

```bash
npm run seed
```

To also connect **your own** account to the demo friends, so they show up on your calendar:

```bash
npm run seed -- --me 2025551234
```

To remove the demo people and everything they own:

```bash
npm run seed -- --clear
```

While dev login is on you can sign in as any demo person with the dev code:

| Person | Phone | In the demo |
| --- | --- | --- |
| Alex Morgan | (202) 555-0100 | The main character: hosts Pizza night, free most evenings |
| Mika Chen | (202) 555-0101 | Hosts weekly Climbing, owns the "Climbing crew" group |
| Jo Lee | (202) 555-0102 | Hosts Board games |
| Sam Rivera | (202) 555-0103 | Free at weekends |
| Priya Patel | (202) 555-0104 | Hosts Pancake brunch next week |
| Devon Brooks | (202) 555-0105 | A **mutual** of Alex (same group, not connected) |
| Riley Kim | (202) 555-0106 | A stranger to Alex: Alex must not see their blocks |

These `555-01xx` numbers are reserved for fiction and can't belong to a real person.

---

## Running it on your own computer

For developers. Needs Node.js 20+ and Docker (for the local Supabase stack).

```bash
npm install
```

```bash
npm run db:start
```

`db:start` prints a local URL and keys. Put them in `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key printed by db:start>
SUPABASE_SECRET_KEY=<secret key printed by db:start>
DEV_LOGIN_ENABLED=true
DEV_LOGIN_CODE=000000
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

```bash
npm run seed
```

```bash
npm run dev
```

Open http://localhost:3000 and sign in as Alex: `(202) 555-0100`, code `000000`.

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the app with live reload |
| `npm run build` / `npm start` | Production build / serve it |
| `npm test` | Run all tests |
| `npm run lint` / `npm run typecheck` | Code checks |
| `npm run seed` | Demo data (see above) |
| `npm run db:start` / `db:stop` | Start / stop local Supabase |
| `npm run db:reset` | Wipe the local database and re-apply the migrations |
| `npm run db:push` | Apply new migrations to the linked hosted project |

Locally, `(202) 555-0100` also accepts the real "texted code" path with the code `123456` (configured in `supabase/config.toml`), which is handy for testing with dev login switched off.

---

## Tests

```bash
npm test
```

No setup needed: the database tests start a real Postgres in memory (PGlite), apply the actual migration files, and run every check as a specific signed-in user, so row-level security is exercised for real.

| File | Covers |
| --- | --- |
| `tests/db/visibility.test.ts` | Sharing and visibility: who can read a block, its RSVPs, chat and share lists; signed-out visitors; profiles; avatar storage |
| `tests/db/connections.test.ts` | Connections, mutuals, groups, blocking |
| `tests/db/events.test.ts` | RSVPs, chat, notifications, invite links |
| `tests/db/messages.test.ts` | Private messages: who can write to whom, privacy, quotes |
| `tests/db/places.test.ts` | Saved places: private to their owner |
| `tests/db/pictures.test.ts` | Event pictures (own folder only, in the invite preview) and hidden places |
| `tests/db/block-chats.test.ts` | Chats in blocks: Free time too, per week, who may write privately to whom, read receipts, the bell |
| `tests/unit/audience.test.ts` | The "Shared with" list: everyone, groups and people ticking on and off |
| `tests/unit/designs.test.ts` | The list of designs (each with its style block and scene), and the pixel art (sizes, colours, animation frames) |
| `tests/unit/time.test.ts` | UTC ↔ local time, daylight saving, splitting by day, formatting |
| `tests/unit/recurrence.test.ts` | Weekly repeats across daylight-saving changes and time zones |
| `tests/unit/intervals.test.ts` | Block overlap, snapping, dragging, resizing, stacking |
| `tests/unit/model.test.ts` | Turning rows into what the calendar draws; the gold "confirmed" rule |
| `tests/unit/helpers.test.ts` | Phone numbers, invite text, default avatars |

When you change a rule in `supabase/migrations`, add or update a test in `tests/db` in the same change.

---

## How it works

### People

- **Connection**: two people where one has shared something with the other. Connections are created by the database, never directly by the app: when you share a block with a person or a group, when someone signs in from your invite link, or when a mutual presses **Connect**.
- **Mutual**: two people in the same group who aren't connected. They see each other's name and picture only, with a **Connect** button.
- **Group**: a named set of people. The owner adds people (from their connections). Any member can share a block with the group in one tap.
- **Remove** ends a connection and withdraws what the two shared directly. **Block** hides everything in both directions and isn't announced to the other person.

### Blocks and who can see them

Every block has an audience:

- **Everyone** (the default): everyone you're connected to, now and later; or
- **Picked people**: the people ticked in the "Shared with" list.

In the editor everyone starts ticked. The **Everyone** row ticks or unticks all of them, each group row ticks or unticks its members, and people can be ticked one by one. When everyone ends up ticked the block goes back to **Everyone**, which also includes people you connect with later. (Blocks saved before this list existed may also be shared with whole groups; their members show as ticked.)

One database function, `private.can_view_block`, decides whether a person may read a block, and every policy that protects blocks, RSVPs, chat messages and share lists goes through it. This is enforced by Postgres row-level security, not by the app: a block that wasn't shared with you never leaves the database.

### Time

- Everything is stored in UTC and shown in the viewer's own time zone. The globe button on the calendar (or the profile page) lets someone pick a different zone; the choice is remembered on that device.
- A weekly repeat is one row. Each occurrence is computed in the time zone the block was created in, so "Tuesdays at 6 PM" stays at 6 PM when the clocks change.
- The week view fits the whole day across the screen (no sideways scrolling) and scrolls endlessly up and down, about a year back and two years ahead. Dragging across a day, or tapping it, adds Free time on the spot.
- The week view shows 8 AM to 11 PM (set in `src/lib/constants.ts`), so an hour stays wide enough to tap on a phone. Anything earlier or later, yours or a friend's (for example after you change time zone), gets a small tab at that end of the day's row showing its time; tapping the tab opens it, or lists them if there are several. A block that is only partly inside those hours is drawn with an arrow on the cut-off end and still opens and drags normally. The day view shows all 24 hours. The block editor accepts any time of day, including blocks that end the next day (up to 24 hours long).

### Sign-in

Phone number plus a texted one-time code (Supabase Auth). The session is kept in a long-lived cookie that is renewed on every visit, so people stay signed in. If it ever expires, the same number and a new code restore everything. A password can be added on the profile page as a second way in.

### Invites

Inviting someone who isn't on wheet creates an unguessable link and a ready-written text, and hands it to the phone's own messaging app. wheet's servers never send texts on a user's behalf. The link shows a small public preview (no address, no guest list); signing up from it connects the newcomer to the sharer. Links last 30 days and can be switched off.

### Finding people

Connections → **Invite by phone number** (`src/components/connections/FindPeople.tsx`, `src/lib/data/find-people.ts`):

- **Type their number.** As soon as it's a whole number, it's looked up. Someone on wheet shows with **Connect**. Someone who isn't gets **Text them an invite** on a phone (Messages opens with the invite written and addressed to them; you press send), or **Copy the invite** on a computer. The invite uses your connect link (a recent one that still has a week to run, or a new one); when they sign up from it, you're connected. wheet doesn't send the text itself: it goes from your phone, as you.
- **Contacts, on phones that allow it.** Chrome on Android shows **Choose from your contacts**: the phone's own picker, then who's on wheet (with their name in your contacts), with **Connect** for each or **Connect with all**. iPhones don't let websites read contacts, and computers don't have the picker, so there's no contacts option there.
- **Requests.** Finding someone doesn't connect you: **Connect** sends a request, they're told ("Alex wants to connect"), and **Requests** at the top of Connections has **Accept** / **Decline** (and **Cancel** for ones you sent). If you both asked, you're connected at once. Declining is quiet: the sender still sees it waiting, and asking again doesn't notify again.
- **Privacy.** Only exact, whole numbers are looked up (no searching by name or part of a number), the numbers aren't stored, and each person can look up at most 3,000 numbers a day (500 at a time). Profile → **Let people who have my number find me** switches being found off. Blocked people never find each other, and a request to someone who blocked you looks sent but goes nowhere.

### Small conveniences

- **Saved places.** Keep a private list of nicknamed places ("Home" → the full address) on the profile page or from the event editor ("Manage saved places"). When hosting, click into the empty "Where" box: your saved places (by nickname) and places from your past events drop down; typing narrows them, and tapping one fills in "Where". Guests see the address, never your nickname. **Save this place** appears under the box when what's there isn't saved yet.
- **Google Maps for "Where".** "Where" has two parts: the box, holding the words guests see ("Joe's Pizza, 7 Carmine St"), and, if the place is pinned, a **Map pin** card under it (with **Open** to check it in Google Maps, and ✕ to remove it). To pin a place, copy it in Google Maps (tap the place, then Share, Copy link; or copy the address bar on a computer) and paste it into the box: the pin goes into the card and the place's name and street go into the box, glowing for a moment. The name comes from what was pasted (the Maps app often copies the name and address with the link), or from the link itself, or, for a short maps.app.goo.gl link, from Google (a small server step, `src/app/(app)/maps-actions.ts`). If no name can be found, the box asks for one. Without a pin, a **Maps** button next to the box looks up what you typed, or opens Google Maps to find a place. Guests tapping the location go straight to the pin. Saved places work the same way (a place saved as only a pin shows its nickname in the box when picked). On the places page (profile, or **Manage** in the editor), **Add a place** starts with three steps: **1. Find it on Google Maps**, 2. Share → Copy link, **3. Paste it here** (a button that reads what you copied; the browser may ask first). The place's name fills in both the address and the place's own name. Every saved and used-before place has a **Maps** button to see where it is. The link is stored at the end of the location text after " · " (`src/lib/maps.ts`), so no database change was needed, and no Google account or key is involved.
- **Used before.** The places from your earlier events are listed under "Used before" in the places manager (not in the editor): **+** saves one under a nickname, **✗** stops it being suggested while typing (the events themselves keep their address; Undo brings it back).
- **Event pictures.** A hosted event can have a picture (the camera button at the end of the title in the editor; once there is one, it shows the picture, tap to change it or ✕ to take it off). It is shrunk on the phone before upload and shown in the event's window on the calendar, on the invite preview and in the link bubble when an invite is texted. The file sits in the `event-pictures` storage bucket under the host's own folder; like profile pictures, anyone holding its address can load it, and the address is only handed out with the event itself.
- **Designs.** Profile → **Design**, or the bottom of the help (**?**) window, switches the look: "Light" (the default), "Retro night", "Mara", "Bulldog", "Vintage", "Sunset", "Noir", "Flowers", "Winter", "Fall", "Summer" and "Beach". The choice is remembered on each device. Every design keeps the pixel fonts and outlined pixel style, and the meaning of the colours (blue Free, green Join me, gold Confirmed).
- **Each design's own logo and help button.** The logo in the top-left corner and the picture on the help (**?**) button change with the design: a glowing blue line mara and an old computer asking "?" (Retro night), the line-drawn mara (as on the browser tab) and the mara swimming in the sea (Light), the classic mara on grass and a mara in profile (Mara), the bulldog in its collar against bricks (Bulldog), a sepia cameo and a magnifying glass (Vintage), a mara in silhouette against the setting sun (Sunset), a mara in a fedora and a fedora (Noir), a flower crown and a daisy (Flowers), a bobble hat and a snowflake (Winter), a maple leaf (Fall), dark glasses and an ice lolly (Summer), a mara in a straw sun hat on the sand and a beach ball (Beach). The browser-tab icon stays the line-drawn mara in every design. All in `src/components/designs/design-icons.ts`.
- **The Bulldog design.** A bulldog's den: a pixel brick wall behind everything, dark chocolate panels, tan leather buttons and a red leather "collar" frame round the calendar, with the bright beams of Retro night. The help button becomes a pixel bulldog, and the help window (and the Design card) has a little scene: the bulldog sits by its bowl, watches a red ball roll in, barks "woof!", watches it roll away and pants happily (`src/components/bulldog`, timing in `globals.css` under `bd-`).
- **Seven more designs, each with a pixel background and a little animated landscape** in the help window and on the Design card (`src/components/designs/LandscapeScene.tsx`, props in `props.ts`, motion in `globals.css` under `ls-`):
  - **Sunset**: bands of evening sky behind everything, plum panels, coral buttons; the sun sets into the sea while a mara watches from an island.
  - **Noir**: black and white with venetian-blind shadows and rain; grey panels, steel-toned beams, red only for delete; a figure under a streetlamp in the rain, with flashes of lightning.
  - **Flowers**: a meadow of tiny flowers, petal-white panels, pink buttons, a green trellis frame; swaying flowers and butterflies.
  - **Winter**: snowflakes on pale blue, snow-white panels, icy buttons, a frosted frame; pines, a snowman and falling snow.
  - **Fall**: leaves on pumpkin tan, cream panels, orange buttons, a dark wood frame; autumn trees, a pumpkin and drifting leaves.
  - **Summer**: little suns on yellow, bright panels, coral buttons, a pool-tile frame; a shining sun, drifting clouds, sunflowers and a bee.
  - **Beach**: sand with shells and starfish, sea-blue buttons, a driftwood frame; rolling waves, a striped umbrella, a gull and a crab.
- **The Vintage design.** Old and classic: aged paper with a faded pixel diamond wallpaper, ivory panels, brass buttons, a walnut frame, and inks in navy, forest green, mustard and oxblood. Its scene is a carved cuckoo clock whose pendulum swings; every twelve seconds the little door opens and the cuckoo leans out to say "wheet!" (`src/components/vintage`, timing under `vc-`).
- **The Mara design.** Named after the mara, a small long-legged rodent from Patagonia: a grassy meadow behind everything, parchment panels and wooden buttons. The help button becomes a mara in profile, and the help window (and the Design card, when Mara is picked) opens with a little scene: a small mara walks across the grass to an alpaca and sits down beside it. Two little stories take turns at random: in one it says "wheet!", gets a fright ("!"), the alpaca shuffles up close and the startled mara scurries back to the other side; in the other the alpaca shuffles up and sits down next to the mara, they sit together for a bit (a heart pops up), and then the mara walks back. The alpaca blinks and chews along the way. Tap the scene to start it from the top; with "reduce motion" on it is a still picture.
- **The block editor, top to bottom:** Free or Join me; for an event, the title line: its main icon (tap to change the icons), the title with faint **+** squares at its end (tap one to add another icon, up to four; tap an added icon to take it off) and the picture button; for Free time, a note instead; **When**, with the day shown with its weekday ("Sun, Nov 29"; tap it for the calendar), from and to, on one line where there's room; for an event, **Where** (with the places list) and **Details**; who it's shared with; then the chat; and last **Ideas**. Weekly repeats and the RSVP switch are no longer in the editor: new blocks are one-off and events always take RSVPs; a block that already repeats weekly says so under When and keeps repeating.
- **Messages over open windows.** Short messages ("Saved", "Taken off your list" with Undo) appear inside whichever window is open, so they can be seen and tapped (an open window covers the rest of the page).
- **Icons come from activities.** There is no separate icon picker on events any more: an event takes its activity's icon (see "Activities and ideas"). An event can still carry several icons (older events, or an activity given several); the first is drawn where space is tight.
- **After saving an event**, it shows the way friends see it, with an **Edit** button under the picture and details to go back to editing; ✕ closes it. Saving Free time just closes the editor, as before.
- **Hover buttons (computers).** Hovering over a friend's event drops down ✓ (I'm in), ✗ (can't make it) and a chat button, so you can answer or write without opening anything. Your own blocks get the chat button too (inside the block), and so does a friend's free time: pointing anywhere along their line (not just at their face) shows two small buttons on the line itself, at its right-hand end (just past the end where the stretch is too short; they don't follow the pointer): chat (with that friend; where several are, the list to pick from) and 💡 ideas of what to do with them then. The chat button drops down a small chat box right there on the calendar: the block's messages and a message box (with the same "To" choice for private messages), which follows the block as the calendar scrolls and closes with Esc, ✕ or a click elsewhere; **Open** opens the full window. The buttons stay while the pointer is anywhere in the strip under the block, and for a moment (0.15 seconds) after it leaves, so a slanting path to them doesn't lose them. Touch screens don't show them; a tap opens the block as usual.
- **The main icon** is a line drawing of the pixel mara's face, charcoal on off-white, in every design: header, browser tab and home screen (option 2 of the ten flat, neutral options drawn in `docs/main-icon-options.png`; in the header of ten designs, `docs/main-icon-options-on-designs.png`; from `src/components/mara/icon-options.ts` by `scripts/main-icon-options.ts`).
- **Yours on top, friends underneath.** Each day on the week calendar has your own lane at the top (your blocks, as thick beams) and friends' lanes under it: their free time as a thin line with small faces, their events as slim outlined bars (stacking into another lane only if they would overlap). So your free time never covers theirs, and you can see where they line up. Hovering one of your own blocks on a computer shows its chat button inside the block. (The single-day view already had yours on the left and friends on the right.)
- **First visit.** Right after someone new gives their name on the Welcome screen, the "How wheet works" window opens by itself (the **?** button opens it any time).
- **The icon picker** (an activity's icon, or the **+** at the end of an event's title) opens straight on every icon: the popular ones, then Food & drink, At home, Out & about, Active and Occasions, all regular emoji, with a box for typing any other. wheet's own pictures (the green door and the maras) aren't offered in it any more.
- **Mara icons.** The twenty pixel maras (different angles, styles and moods; see `docs/mara-icon-examples.png` and `docs/mara-icon-examples-2.png`) were offered in the icon picker; they're no longer in it, but activities and events that already have one keep showing it. They are stored as short codes (`:m1:` to `:m20:`), drawn as pictures, and written as 🐾 in text messages and tab titles. Three maras fit in one event (the icon field holds 16 characters). The pictures are defined in `src/components/mara/icon-set.ts`; `scripts/mara-icon-examples.ts` redraws the two sheets.
- **Maras on the calendar.** Now and then (about once a minute, in every design) a mara visits the week calendar. Usually a curious one pops its head up from behind a block, looks around, wonders "?", and ducks back down. Sometimes (at most every few minutes), when a day on screen has three or more empty hours, one walks along that stretch, stops, and suggests a block there: a dashed outline shows where, and its speech bubble says "Free 1 – 3 PM? Tap to add it". Tapping the bubble adds that Free block (with Undo); pointing at the bubble keeps the mara waiting. They wait while a block is dragged, a window or chat box is open, or the page is in the background, and never appear with "reduce motion" on (`src/components/mara/CalendarMaras.tsx`, `MaraPeek.tsx`, `MaraWalk.tsx`).
- **The invite mara.** A few seconds after the block editor opens, a mara pops up from behind the **Save & invite** button, says "Psst! Invite friends" and nods at it while the button flashes, then ducks back down (once each time the editor opens; `src/components/mara/MaraNudge.tsx`).
- **No Free time over your own events.** Adding, dragging or editing Free time so it covers one of your events is refused, with a message saying which event ("You're hosting Dinner then (7 – 9 PM). Free time can't overlap your events."). Hosting an event inside your Free time is still fine, and Free time that already holds one of your events can still be stretched or shortened; it just can't be moved onto another. As before, two Free blocks or two events can't overlap each other either.
- **Grabbing an edge.** Pressing in the empty space right beside one of your blocks grabs that block's edge instead of starting a new block; a tap there opens the block. To make a block that touches another, start further away and drag up to it.
- **A phone held sideways.** On the calendar the header and toolbar tuck away to leave the height to the calendar; a small button in the corner brings them back.

### Activities and ideas

Things to do together, and where (`src/lib/activities.ts`, screens in `src/components/activities`).

- **Activities.** Profile → **Activities** (or **Manage** next to "Activity" in the editor) shows activities in sections: Food & drink, At home, Out & about, Active, From afar. Each section lists wheet's ideas (81 in all) and any of your own. **+** adds one to your list (✓); tapping ✓ takes it off again (with Undo). Each section starts with **+ New activity**, which only needs a name; **More options** adds **favourite spots** from your saved places (each spot makes a **pair**, "Brunch · Joe's Diner", picked in one tap) and an icon, all optional. Tap one of yours to change those later. An activity without an icon uses the idea list's, or its section's (🍴 🏠 🌳 🏃 💬). Only you see your list.
- **Place types.** Saved places can have a type: House, Restaurant, Café, Bar, Park, Outdoors, Remote, Gym, Venue, Shops, or your own (**+ Other**, e.g. "Rooftop"). Your own types are offered again. When an idea from the list is the plan, saved places of the sort it usually happens in come first (Brunch: restaurants and cafés).
- **Hosting.** The editor's **Ideas** section (at the bottom, below the chat) lists your activities and pairs: one tap gives the event that idea's icon and, unless you typed your own title, its name; a pair fills in the place too. Tap it again to take it off (back to wheet's open door). **More ideas** opens every activity by section, with **+ New activity**; **Find places … near home** opens real places for the idea from Google Maps; **Manage** opens your activities. (Until you have activities of your own, the section offers ideas that suit the time of day.) Icons can also be added by hand with the **+** at the end of the title.
- **Ideas on Free time.** Free time can carry up to six ideas of what to do: add your activities, pairs or ideas from the list in a tap, or type your own. Friends see them on the calendar (the ideas' icons on the block, or beside your face on theirs, where there's room; a bulb where there isn't) and tap **Up for it?** on the ones they'd do; you're notified ("Mika is up for Brunch"), see their faces by each idea (most-picked first), and **Make it the plan** turns the Free time into an event with that idea (icon, title, place) for you to check and save. Picks are per week of a weekly repeat, and an idea taken off takes its picks with it.
- **Options to vote on, for events.** A "Join me" event can carry up to six options too (in the editor's Ideas section, under the quick ideas: **Add an option**): not sure whether it's bowling or pizza, add both and friends tap **Up for it?** in the event's window, as on Free time. The block shows a bulb and how many; **Make it the plan** gives the event that option's name, icon and place. (Needs `20261207000100_event_ideas.sql` for the votes.)
- **Find a place near home.** Under "Where" in the editor, **Find places for bowling near home** (or "Find a place near home" with no activity chosen) asks Google Maps for real places for the activity, around your saved place called **Home** (or one with "home" in its name; San Francisco if there's none). Each comes with its rating, kind, price, distance and whether it's open now; **Use** puts it in "Where" with its map pin, **Maps** opens it, the star saves it to your places. Shortcuts at the top (Brunch, Coffee, Park, Bowling, Climbing…) or a search box ("ramen", "rooftop bar") look for anything else. Each idea from the list knows what to search for (bowling → "bowling alley", park hang → "park"; at-home ideas have nothing to search for); your own activities are searched by name. Needs a Google Maps key (Step 6); `src/lib/places-search.ts`, `src/app/(app)/place-search-actions.ts`, `src/components/places/PlaceFinder.tsx`.
- **Upcoming events.** Ideas also shows events near Home: local happenings in and around San Francisco for the coming week from Funcheap SF and DoTheBay (no key needed), and concerts, games and shows for two weeks from Ticketmaster and SeatGeek (whichever has a key, Step 6): under **Events**, and a few mixed in with the ideas. Each card shows when, where, how far, the price when the listing says ("Free", "$18") and where it's from. An event that starts while friends are free goes with them ("Mika and Priya are free Mon 7 – 9 PM"). **Invite them** / **Host it** makes an event of your own at its time (three hours), with the venue and the tickets link; **Tickets** opens the listing; **Share** sends it. `src/lib/events-search.ts`, `src/app/(app)/event-search-actions.ts`.
- **Ideas for a friend's free time.** Tapping friends' free time opens who's free with **Ideas** (beside **Host something then**), a friend's own free time has **Ideas for this time**, and on a computer the 💡 hover button does the same: the Ideas browser just for that time with those friends ("Ideas with Mika and Jo · Tue, Dec 8, 7 – 9 PM"): every idea that suits that time of day and season, best fits first (your pairs and activities above the list), and any events near home then, each with **Invite them**, **Add to your free time**, **Share** and so on (`suggestionsFor` and `clusterWindow` in `src/lib/activities.ts`).
- **The Ideas browser.** **Ideas** in the calendar's toolbar opens cards to flip through (arrows, swipe or the arrow keys). It opens on a few upcoming events (those while friends are free first), then ideas for times when friends are free in the next two weeks ("Sam and Mika are free Sun 12 – 4 PM"), each with the idea that fits that time best (your pairs and activities first, then the list; brunch in the morning, at weekends; nothing out of season); then your own activities, then the list, in an order that changes daily. Filters: All, With friends, or a kind of idea. On each card: **Invite them** / **Host it** (a new event with the plan, at that time and shared with those friends; on its own, at the next time it suits), **Add to your free time** (as an idea; or **Be free then too**, new Free time then with the idea on it), **Share** (the phone's share sheet, or copy: "Anyone up for brunch Sunday 12 – 4 PM? 🥞") and, for ideas from the list, **Save** to your activities. **Places** (for ideas you go out for) shows real places near Home for it; **Host it here** makes the event there. **🎬 Movies** (in the filter row, and on movie ideas: See a movie, Movie night, Watch party) opens the movie finder (below); picking a movie hosts it.
- **Movies.** The movie finder (**🎬 Movies** in the Ideas browser, and **🎬 Find a movie** in the editor when the plan is a movie) shows what's **in theaters** now, what's **popular**, or any movie by name, from TMDB (The Movie Database): poster, year, rating and story, and where it can be **streamed, rented or bought** (JustWatch's data, via TMDB). For one in theaters, **Showtimes** opens Fandango's search for it (Fandango has no public API, and Letterboxd's is by request only, so neither can be asked directly). **Use this movie** names the event after it ("See a movie: Dune") and puts its TMDB page (and the showtimes link) in the details. Needs a free TMDB key (Step 6, "Movies"); without one the finder says so. TMDB is credited under the list, as its terms ask. `src/lib/movies.ts`, `src/app/(app)/movie-search-actions.ts`, `src/components/activities/MovieFinder.tsx`.

### Adventures

A game for two friends, played whenever each of you is free (`src/lib/adventure` for the rules, `src/components/adventure` for the screens, page `/adventure`). The **Start an adventure** button (a treasure map) is at the top of the help window and of Connections.

- **Starting.** Adventures lists your adventures, and your connections with a **Start** button each (one adventure per friend at a time). It starts straight away: you pick your hero and play, and your friend is told ("Alex started an adventure with you") and joins whenever they like.
- **Heroes.** Eight animal heroes (Mara Ranger, Bulldog Knight, Alpaca Healer, Owl Sage, Fox Tinkerer, Tortoise Guardian, Rabbit Scout, Raccoon Rogue), each with its own mix of the **12 attributes**: Clever, Fast, Strong, Noble, Compassion, Fearless, Inventive, Resilient, Hard-working, Honesty, Selflessness and Ambition (1 to 1000). **Attribute tiers**: every 20 points fills a bar, and the next tier starts over it in a new colour and pattern: **Blue** (1–20), **Green** (21–40, with a shine), **Gold** (41–60, striped), **Violet** (61–80, checked), **Crimson** (81–100, dotted) and **Prismatic** (101–120, a sparkling rainbow), then forty-four more up to 1000: stones and gems (Obsidian, Jade, Sapphire, Ruby, Emerald…), the sky (Starlight, Aurora, Nebula, Comet, Eclipse…) and beyond (Void, Ethereal, Mythic, Legendary, Olympian, Divine… Eternal, Infinite, Primordial, Omega and, at 1000, **Apex**), each with its own colour and a pattern (sparkles, waves, a glow, stars, flames, a galaxy). Only the tiers a hero has reached are shown, and the next one up; the rest stay a surprise. Past 20 the number shows on a badge in its tier's colour. Each tier up takes more training per point (a point past 20 takes 1.5× the training, past 40 2×, and so on up to Prismatic, then a fifth more again for each tier past it), and in the arena points past 20 count for less and less (40 counts as about 23, 120 as about 27, 1000 under 30), so higher tiers help without breaking the game. Your two heroes make a **bond** with its own name ("The Tinkering Wind"), the same for both of you, and in the arena each borrows a little of the other's best attribute. Everything that happens depends on the pair.
- **Levels and the skill tree.** XP comes from everything; each level gives one **skill point**. Four branches (Swift, Cunning, Might, Heart) of **twelve skills** each (48 in all), six tiers high and three lanes wide (`src/lib/adventure/skills.ts`). Each skill grows from the one below it, and the choices are hard ones: **each branch forks at tier 2** (Dash or Light Step, Lure or Camouflage, Shout or Sturdy, Rally or Cheer): learning one side closes the other and every skill above it (shown greyed with ✖), leaving that side's path plus a short middle road that opens from either. **A hero gets just one ultimate**, the top skill of any one branch. Changing your mind costs a point: on a closed skill, **↺ Start over** forgets that branch and gives back all its points but one. Higher tiers need levels 2, 4, 6, 8 and 10, and some an attribute (Quake needs Strong 8). **Ranks**: each skill takes many points, each making it stronger: 15 for a first-tier skill, then 13, 11, 9, 7 and 5 for an ultimate (ten on average). An always-on skill's effect grows with every point (Quick Feet is 2% faster a point, Iron Will 4% shorter stuns a point), and a button lasts 6% longer, reaches 3% further and recharges 3% sooner for each point past the first. **Half the skills are passive** (∞, always on) and half active (⚡, buttons): six of each in every branch, and each fork is one of each. The always-on ones include **Sidestep** (a chance a stun or trap misses you), **Camouflage** (critters let you closer; a chance rivals' stuns miss), **Snare** (catches sometimes leave a trap behind), **Net Throw** (a catch sometimes nets another), **Shield** (blocks a stun, then recharges), **Bulwark** (shorter stuns while near your partner) and **Mend** (a chance a stun on you or your partner is shaken off). **Seven into the arena**: a hero takes up to seven active skills into the arena as buttons (keys 1–7), chosen on the hero sheet under **Into the arena**; until you choose, your highest ones go. Computer rivals take seven too. Computer rivals keep to the same rules. Some favourites: **Pitfall** digs a pit that critters fall into and count as yours; **Bait Cage** draws critters in from around it; **Afterimage** leaves a ghost of you that catches what it touches; **Pounce** leaps onto a critter; **Pickpocket** takes a catch from each rival you stun; **Guardian** stuns back whoever stuns your partner; **Tether** swaps places with your partner; **Spider Web** slows rivals to a crawl; **Strong Arms** sometimes counts a catch twice; **Time Slip** slows everyone else; **Grand Lure** calls every critter to you; **Titan** makes you huge. There are far more ranks than points, so each hero ends up different. **Levels never stop**: every 20th level is a **prestige** (Bronze, Silver, Gold, Platinum, Diamond, then Legend 1, 2…), with a badge beside the hero's level and a bonus skill point. **Skills keep growing too**: a skill at its last rank can take more points as **mastery** (✦; up to 100 more): buttons recharge 2% faster a point (up to 40%), always-on skills get 3% stronger a point (up to 60%), and every 20 levels in a skill puts a prestige medal on it. The **Heroes** tab shows both heroes' attributes and trees, with lines between skills lit along the paths taken; tap a skill to read it, and **Learn it** to spend a point. A number on the tab means you have points to spend.
- **The story.** A choose-your-own-adventure with dilemmas, read as pages: **‹ ›** (or the arrow keys, or **Next ›**) turn them, and **Latest** jumps to the newest. Each player has a part of their own, played alone whenever they like, and the story stops at scenes **for both** until both have answered (the scene says **🧍 Your part**, **👤 Mika's part** or **👥 Together**). Both players read the whole story in order: their friend's part appears as its own pages, told about the friend ("Alex was small then…", "Alex chose: …"), and a part the friend hasn't played yet shows as one "Meanwhile…" page until they do. Every answer changes your own hero, and the page stays to show what came of it; at a scene for both, what happens next depends on the two answers together (agreeing, or which two different ones) and changes both heroes. Answering first is fine: "Waiting for Mika to get here (they're at "Smoke on the island")". The Story tab opens on the first of your friend's scenes you haven't read, or your own scene, and remembers your page. A **!** on Story means there's something for you to play.
  - *Chapter 1, The Island.* The two heroes are children. Whoever started the adventure plays the first part: camping on an island in the lake with their friend **Rook**, who gets a call about a little emergency in the morning and sails off without them (dropping their phone in the lake on the way); alone, they search for the phone, explore, cut a foot, get chased by a goose, break their fishing pole, and fall asleep hungry and sad. The friend plays the second part: out at dawn in Gran's sailboat, they see smoke on the island and find the sleeping camper. Then, together: **Breakfast** (a fish, then off to the boat, sailing home as friends) and **Running into Rook**: forgive Rook, or stay mad and ditch Rook as a friend. That choice sets each hero on a **road**, a playstyle: **The Kind Road** 🕊️ (+Compassion, Selflessness, Noble; leans toward the Heart skills) or **The Proud Road** 🔥 (+Fearless, Ambition, Strong, −Compassion; leans toward Might). The road shows on the hero's page and in the skill tree, and the story remembers what happened to Rook (forgiven, a rival, or unsure) for later chapters.
  - *Films.* Each scene of Chapter 1 opens with a short animated pixel film (14 to 32 seconds) above its words. They all happen in one big world (`src/components/adventure/film/world.tsx`): the hometown on the far shore with its houses, church, fields and dock; mountains with snow; the lake with waves, lily pads, a buoy, jumping fish and a far-off sailboat; clouds and birds; and the island itself, with a beach cove, the camp clearing, pines and birches, berry bushes, a rocky peak, the reeds with the goose's nest, shells and driftwood. The sky changes with the time of day (dawn, morning, day, afternoon, night with stars and a moon). A camera moves round the world, zooming far out (the sail out to the island, Rook sailing home, the view from the peak, the trip home) and close in when people talk. Speech bubbles and comic sounds ("RING!", "OUCH!", "HISS!", "CRACK!") come from whoever says them and move with them; there are tears, rain clouds, a thought of home, a heart, a sock tied round a sore foot. Captions run along the bottom. The bar under a film shows how far it's got, with ⏭ Skip and ↻ Replay; with reduced motion it shows the last moment. The engine (`film/engine.tsx`) moves things along *tracks* of key moments (position, size, turning, facing, fading) and eases between them; each film (`film/films.tsx`) is the world at a time of day plus the people, their tracks, what they say and when, and the camera. To add one, write a function from the cast to a film and list it in `FILMS` under the scene's id. Small loops (waves, flames, smoke, stars, clouds, birds) are in `globals.css` under `.sa-`.
  - *Chapter 2, The Lantern Valley* (six scenes for both) follows, a few summers later. Some of its answers are only open to pairs strong enough together ("Needs 12 Inventive between you").
- **The arena.** Twenty heroes on stone platforms in a ring (you, your friend's hero run by the computer, and 18 rivals). At "Go!" everyone runs to catch critters for a minute; the tally at the end decides the places. Steer with the arrow keys / WASD or by tapping where to run; skills are buttons (or keys 1–9). Computer rivals take their own random paths up the skill tree and use their skills when it makes sense. Stunning your own partner is allowed, but it costs you Noble (and toughens them up); helping them (Rally, Share, Inspire, Bulwark, Shepherd, Together…) raises your Selflessness. Winning: +1 Ambition.
- **The Jungle.** Winning a match in the Stone Ring opens a second arena for that hero: **25 heroes** in an arena **half as wide again**, with trees and boulders in the way, mud and a winding stream that slow you (Light Step helps), and tall grass that hides critters (rivals don't see them; Keen Eye does). Its creatures: beetles, hopping frogs (1 each), parrots and monkeys (2), and the rare golden lizard (3). Rivals are three levels tougher, and everything it pays (XP, coins, and timber, wool, honey and crystals for the village) is half as much again. Pick the arena before each match. Winning in the Jungle opens the **Frozen Caves** (30 heroes; slippery ice you slide on and can hardly turn on, icicles in the way; penguins, snow hares and crystal bats), winning there opens the **Volcano** (35 heroes; lava pools that burn, stun and throw you out, geysers that glow, then erupt and blast everyone nearby; fire beetles, salamanders and the rare phoenix chick, worth 4), and winning there opens the **Sky Isles** (40 heroes; gaps in the clouds that drop you back to your platform, gusts of wind that push you, clouds hiding critters; cloud sheep, storm birds and the very rare sky whale, worth 6). Each arena is bigger, its rivals tougher, and its rewards bigger (1.5× in the Jungle up to 3× in the Sky Isles); computer rivals steer round lava, gaps and geysers about to blow.
- **Training.** (The Long Road, Number Crunch and Siege Smash are put away for now: not listed in Training, though their rules and screens are kept; `HIDDEN` in `Training.tsx` brings them back.) Games played alone that train attributes: **Snake** (Fast, Hard-working), **Dual N-Back** (Clever, Inventive) and **Tower Defense** (Inventive, Resilient). Dual N-Back: every three seconds a square lights up on a 3 × 3 grid while a letter is said out loud (it needs sound; letters are said as words, never "capital C"). Press **Position** (or A) when the square is where it was n turns before, and **Sound** (or L) when the letter is the one from n turns before. A round is 20 + n turns with six matches of each kind; **How to play** on its first screen explains it with an example, **❚❚ Pause** (or P, or switching away from the page) stops the round, and the row of levels (1- to 9-back) picks the level before each round. **Levels open one at a time:** score the pass mark, **80%** (matches caught, out of matches and wrong presses), at your highest open level to open the next (🔒 until then; any level you've opened can be played again). Everyone starts at **2-back** (1-back is open too); heroes who had already reached a higher level keep it. The save checks the level played is open (`nbackOpen` per hero; `NBACK_PASS` in `minigames.ts`). Each match caught scores n points (a wrong press loses n), so higher levels score more; after a round it suggests a level (up after a pass, down under 50%). Scores give training progress (100 makes a point), XP and coins, and bring the village resources (what each game trains and brings is in `src/lib/adventure/games.ts`).
- **Number Crunch** 🔢 (`src/lib/adventure/crunch.ts`, `CrunchGame.tsx`; trains Clever and Fast): a grid of numbers under a rule ("Multiples of 3", "Prime numbers", "Sums equal to 12", "Fractions equal to ½"…). Walk your hero round the grid (arrow keys, or tap a square to step toward it) and gobble (Space, or tap your own square) every number that fits. A wrong gobble costs a life and says why ("15 = 3 × 5"); so does meeting a Grumble, the grid's grumpy wanderers (some chase you). Clear the grid to go up a level: harder rules, more and faster Grumbles.
- **Wild Life** 🦊 (`src/lib/adventure/wild.ts`, `WildGame.tsx`; trains Fearless and Clever): food chains in six real habitats, each with four real animals to play, low and high in the chain: the **Lake** (minnow, bluegill, bass, pike), the **Amazon Jungle** (poison dart frog, capuchin monkey, green iguana, jaguar), the **Rocky Mountains** (pika, mountain goat, golden eagle, cougar), the **African Plains** (meerkat, zebra, cheetah, lion), the **Arctic Ice** (Arctic fox, snowy owl, ringed seal, polar bear) and the **Sonoran Desert** (kangaroo rat, desert tortoise, roadrunner, coyote). Twenty things come by, one at a time (prey, hunters, plants, and dangers like fires, floods, rockslides, poison frogs and fishing hooks): eat it, flee or hide, or ignore it. The answers follow real ecology (meerkats eat scorpions, roadrunners kill rattlesnakes, Arctic foxes clean up polar bears' leftovers, a cheetah can't take a zebra) and each one explains why. Food keeps your energy up; meeting a hunter or eating poison costs a life. **Round 2** (`wild-2.ts`) is wilder, with five animals to play in most habitats and many of them groups: the 🐠 **Coral Reef** (a school of sardines, an octopus, a mantis shrimp, a blacktip reef shark, a loggerhead turtle; with dolphins herding bait balls, a stonefish, and a plastic bag that looks like a jellyfish), 🐺 **Packs & Herds** in a Yellowstone winter (a wolf pack, a bison herd, an "unkindness" of ravens that follows the wolves, a beaver colony; geysers, thin ice and avalanches), 🐜 **Bug Battles** (a honeybee colony, an army ant swarm, a praying mantis, a bombardier beetle, a locust swarm; giant hornets, crab spiders, a Venus flytrap and a toad that spits out the beetle), the 🦖 **Lost World**, where time got muddled (a Deinonychus pack, Triceratops and Pteranodon, alongside a woolly mammoth and a sabre-toothed cat from 66 million years later; a T. rex, a mosasaur, dire wolves, a tar pit and the asteroid), 🥊 **Unlikely Rivals** from every continent (a honey badger, a kangaroo, a penguin colony, a Komodo dragon, a chimpanzee troop; and a polar bear, which in real life never meets a penguin) and the 🐉 **Mythic Isles** (a unicorn, a griffin, a kraken, a phoenix, a swarm of pixies; a dragon, a manticore, a roc, the Hydra, Leviathan, a basilisk's stare, the sirens' song), whose facts come from the myths and say where (Ovid's phoenix living on frankincense, Sinbad's roc carrying off elephants, griffins that hunt horses). The habitat list shows the two rounds under their own headings. **The look**: every habitat is painted as a pixel scene (`wild-scene.ts`: 160 × 64 dots, scaled up, with stepped dithered skies), from the lake's light shafts and weed beds to the reef's corals, the Arctic's northern lights and icebergs, the desert's mesas and saguaros, the meadow seen from an inch high, the Lost World's smoking volcano, a horizon that runs from desert through savanna to snow for the Unlikely Rivals, and a moonlit castle for the Mythic Isles; things move in them about ten times a second (clouds, bubbles, snow, leaves, fireflies, pollen, embers, geyser steam, birds, glinting water), unless the device asks for less motion. Every creature is drawn in pixels too. About 90 animals are drawn whole, side on, to look like what they are (`wild-critters.ts`): the zebra in its stripes and the lion with his mane, a pika with round ears and a mouthful of flowers, the lake's four fish each their own shape (a slim minnow, a round bluegill with its dark ear flap, a big-mouthed bass, a long duck-billed pike), frogs, a heron and the pond's nymphs and water fleas, the Lost World's Deinonychus, T. rex, Triceratops, Pteranodon, mosasaur, mammoth and sabre-toothed cat, an emperor penguin, a Komodo dragon with its forked tongue, and the Mythic Isles' unicorn, griffin, kraken, phoenix, pixies, dragon, manticore, Hydra, Leviathan and more; and every animal whose emoji is only a face (wolves, foxes, bears, boars, rodents, frogs) is drawn as its whole body instead. Each is painted from simple shapes and turned into pixel art that keeps each dot's main colour (`pixel-paint.ts`), at one or two screen pixels a dot. Everything else is its emoji repainted as pixel art (colours stepped like an old palette, with a dark outline; `PixelEmoji.tsx`). Creatures stand on a shadow, and groups (a pack, a school, a swarm, a colony, a troop) show as three together. Each habitat in the list shows its scene with its animals standing in it, and choosing an animal shows the place as a banner.
- **The Long Road** 🐪 (`src/lib/adventure/trail.ts`, `TrailGame.tsx`; trains Resilient and Ambition): lead a journey from history: **Wagons West** (1848, Independence to Oregon), **The Silk Road** (1271, Venice to Khanbaliq) or **Across the Pacific** (about 1000, Tahiti to Hawaiʻi by the stars). Each turn travel on (steady or pushing hard), rest, or find food (hunt, trade, fish), on full or half rations; decide what to do at rivers, sandstorms, squalls, bandits and the rest; and read about every landmark you reach. A **world map** (`TrailMap.tsx`; coastlines from Natural Earth via world-atlas, in `world-land.ts`) shows each journey's real route and landmarks, the way travelled so far and where you are now; the journey list shows all three routes on one map. Score: landmarks reached, and a bonus for arriving with your party well.
- **Siege Smash** 🪨 (`src/lib/adventure/siege.ts`, `SiegeGame.tsx`, physics by the matter-js library; trains Strong and Inventive): drag back anywhere to pull the sling (dots show the rock's path), let go to fire, and knock out every critter in the tower: then on to the next level and a new theme every time (a sand castle of crabs, a snow fort of snowmen, a candy tower, a robot works, a haunted tower of ghosts, a treehouse of raccoons, a pirate fort of parrots, a cheese castle of mice). Each place has its own materials: sand crumbles, ice is slippery, metal is heavy and never breaks. Knock out the supports and everything above comes down: a critter that falls a floor or more is knocked out by the drop, and blocks that crash to the ground can break. More towers, floors and critters as you go; rocks left over when a level's cleared are bonus points.
- **Ant Hill** 🐜 (`src/lib/adventure/ants.ts`, `AntGame.tsx`; trains Hard-working and Selflessness): run an ant colony for a season on a big patch of ground drawn in 3D: rolling hills (a height map, shaded by slope), ponds, rocks and fallen logs that everything walks round (each creature follows the shortest way over the tiles), with soil walls along the front edges. Drag to look around, pinch / the mouse wheel / − + to zoom, **🦸 Find** to jump to your hero. Under the map, the chosen nest seen from the side: its tunnels and chambers, the queen and her eggs, the food store, and the ants inside. Hand out jobs as real ant counts: +/− for diggers, nurses and soldiers (you can only hand out the ants you have; everyone else forages, and if ants are lost the biggest jobs shrink to fit). Foragers fetch food (two at a time) only from within reach of a nest (the dotted rings; faded food is out of reach); the queen lays while there's food and room, nurses help the eggs hatch, diggers dig chambers (room for 6 ants each, 10 per nest; they work on the nest with fewest), and soldiers share out the nests and go after raiders near them. Everyone eats every 30 seconds; with no food, ants starve. Three things to tap: **🦸 Send hero** (a big ant that walks where you tap and fights what it finds; it heals when idle and is back at home 15 s after being knocked out), **🚩 Mark food** (foragers go there first) and **🏠 New nest** (12 food: a "satellite" nest, as real wood ants make, at least 6 tiles from your others and no more than 26 from one; food near it is in reach, and it has its own chambers). **Four levels**, each opened by ending the one before with at least its goal of ants (kept per hero as `antLevels`): **Back Garden** (48 × 48, 4 minutes, goal 30; fire ants), **Wildflower Meadow** (64 × 64, 5 minutes, goal 65, so you need a second nest; fire ants, aphids to farm for honeydew, and **yellowjackets** that snatch a worker off the ground unless ants reach it in time), **Oak Woodland** (80 × 80, 6 minutes, goal 65; fire ants and **amazon ants**, which steal your eggs; yellowjackets and **wolf spiders** that lurk by your food and pounce), and **Rainforest Floor** (96 × 96, 7 minutes, goal 75; **army ant** columns, giant **bullet ants**, amazon ants, wasps and spiders). Raids grow each time; raiders beaten drop what they took. The levels list each enemy with its real species, and the levels were balanced with a simulated player. Speed ×1–×3 and pause. Score: ants, a point for every three food, two for each enemy beaten and five for each extra nest, times the level's worth (×1 up to ×2.5); the end screen says how ants were lost (fighting, starving, wasps, spiders).
- **Wisdom Cards** 🃏 (`src/lib/adventure/wisdom.ts`, questions in `wisdom-decks.ts` to `wisdom-decks-4.ts` and `wisdom-levels-1.ts` to `wisdom-levels-10.ts`, screen `WisdomCards.tsx`): a quiz-book style flashcard game that trains Clever and Honesty. Pick a deck, answer ten cards (four answers each, tap or keys 1–4), and each card turns over to show the right answer and a line to learn from. Eight or more right **masters** a deck ⭐. **Topics and levels**: there are 56 topics, and each has three decks, **I**, **II** and **III** (168 decks, 2,284 cards). Mastering a topic's level I opens its level II, and II opens III. Level I decks have 16 to 20 cards; levels II and III (in `wisdom-levels-*.ts`, 12 cards each, every one with a line on its back and a Wikipedia article to read more) go further into the same subject. **The tree**: **General Knowledge I → II → III**, and General Knowledge III opens all nine first branches: **Maths**, **Science**, **Geography**, **World History**, **Philosophy**, **Classic Novels**, **Film**, **Music** and **Art History**. From there: Maths → **Statistics**, **Algebra**, **Geometry** and **Computer Science**; Maths and Science → **Physics**; Science → **Chemistry**, **Earth & Space**, **Molecular Biology** and **Anatomy**; Science and Geography → **Ecology**; World History → **Economics** and **Myths & Legends**; Philosophy → **Psychology**; Classic Novels → **Poetry** and **Plays & Drama** (both together → **World Literature**); Music → **Music Theory**; Art History → **Architecture**. Further on, most topics need level I of what they grow from, but the more advanced ones need level II: Algebra II → **Calculus**; Algebra II and Geometry → **Linear Algebra**; Statistics → **Probability** and **Biostatistics**; Physics → **Electricity & Magnetism**; Physics and Chemistry → **Thermodynamics** and **Materials Science**; Chemistry II → **Organic Chemistry**; Earth & Space and Chemistry → **Geology**; Molecular Biology → **Genetics** and **Cell Biology**; Anatomy → **Physiology**; Probability II → **Statistical Inference**; Probability II and Calculus II → **Machine Learning**; Physics II and Calculus → **Classical Mechanics**; Electricity & Magnetism II → **Modern Physics**; Geology and Thermodynamics II → **Climate Science**; Geology and Geography II → **Oceanography**; Organic Chemistry II and Cell Biology → **Biochemistry**; Physiology II → **Neuroscience**; Biostatistics II → **Epidemiology**; Cell Biology II → **Immunology**; Genetics → **Evolution**; Cell Biology → **Microbiology**; and at the top, Machine Learning II → **Language Models**, Modern Physics II → **Quantum Mechanics**, Earth & Space II and Modern Physics II → **Cosmology**, and Biochemistry II and Physiology II → **Pharmacology**. Twenty topics are shaped after free university courses (MIT, Yale, Harvard and others), named in the topic's blurb. **What's hidden**: a topic shows on the tree once everything it grows from is open (or once you've played any of its decks), so you see the next locked layer but nothing beyond it; a new player sees only General Knowledge, and the rest of the tree appears as you master your way out (`discovered()` in `wisdom.ts`). A deck you've already played stays open even if the tree has changed round it. **On screen** the tree grows left to right from General Knowledge, like a strategy game's tech tree: one column per step out (headed with what its right answers are worth), each main branch kept together (maths, science, the wider world, then the arts), and each topic level with the topics it grows from, joined by lines (green once the deck it needs is mastered, with a small II or III where it needs more than level I; a line that skips a column runs through a gap). The layout is worked out in `topicTree()` in `wisdom.ts`: repeated sweeps pull each topic toward the topics it needs and those that need it, and each column is spread out as little as it can be (least squares, keeping topics a row apart); topics keep their column as the tree is revealed. Each topic is one tile, with its levels II and III folded underneath as a little stack (coloured by how each stands) and three buttons along the bottom, I, II and III (⭐ once mastered). Tap the tile to play the next deck to work on, tap a level to play that one, or tap a locked one to see all three levels, what each is about and what opens it, with buttons to play those decks. After mastering a deck, **On to** the next level is one tap. On a phone the tree scrolls sideways, starting at the furthest topic you can play. Further along the tree, and higher up a topic, decks score more: a right answer is worth the topic's column plus half for each level (1× for General Knowledge I up to 7× for Language Models III). Every card has an explanation on its back (older cards' extra lines are in `wisdom-why.ts`), and over 100 cards show a small diagram too: dice, bell curves, a Punnett square, DNA, a neuron, an ROC curve, a neural network, a film strip and about 50 more, drawn in `WisdomPic.tsx` (which card shows which: `wisdom-pics.ts`). Under a turned card, **📖 More about this** opens a longer explanation where there is one, a **Read more on Wikipedia** link to the right article, and **🎓 Free courses to go further**: up to three free courses that suit the deck's topic and level, from MIT OpenCourseWare, Open Yale Courses, Harvard, Stanford, Khan Academy, OpenStax's open textbooks and a few others (`wisdom-courses.ts`; every topic but General Knowledge has some, and every link was checked). The same courses show at the end of a round, and a topic's popup lists them all, with the levels each suits. Cards you missed come back first next round (remembered on the device), and the end of a round lists them with their answers. Each hero's best in each deck is saved with the adventure.
- **Flock & Fangs** 🐑 (rules in `src/lib/adventure/flock.ts` and, for online rounds, `flock-room.ts`; the screen in `src/components/adventure/FlockGame.tsx`, drawing in `flock-draw.ts`, setup and lobby in `FlockSetup.tsx`, the connection in `useFlockRoom.ts`; trains Inventive and Fearless): sheep against wolves, bears and sharks, in the spirit of the old "sheep tag" custom games but all our own. A sheep is one tile and slips through a gap one tile wide; a hunter is two tiles by two and needs a gap of two, so a wall with a one-tile door keeps hunters out while sheep come and go. Sheep walk with **WASD** and build a farm next to them with **I J K L** (up, left, down, right; 1–6 picks the farm, and outlines show where each key would put it); **tap twice** (within about half a second) at a farm to clear it: your own, or another sheep's (to get out of someone else's walls); half the gold that went into it goes back to whoever built it (holding a key never clears; the computer's sheep only clear their own). When a sheep is caught, **its farms vanish** with it. Farms: 🌾 medium (free, one bite), 🌱 small (3 gold, earns its owner gold while it stands), 🧱 hard (6 gold, two bites), 🌵 thorn (8 gold, stings the hunter that breaks it so it stops for 2 s), 🪨 stone (16 gold, four bites) and 🏚️ large (a 2 × 2 barn, 12 gold, three bites). 🔨 **Workshop** (key 7, 20 gold, three bites) unlocks **upgrades** while it stands (lose it and they lock again, so keep it inside your walls). With **⬆ Upgrade** picked (key 8), face one of your farms and press I J K L: it turns into the next kind along its line, whole again. 🌾 hay → 🧱 hedge (6 gold) → 🪨 stone (14) → 🏰 **fortress** (30: eight bites); 🌵 thorns → ⚡ **electric fence** (30: four bites, and every bite stuns the biter for 2.5 s, the one thing that slows a bear); 🌱 clover → 💰 **gold mine** (40: two bites, earns a gold a second); 🏚️ barn → 🏯 **stronghold** (35: 2 × 2, nine bites). Fortresses, electric fences, gold mines and strongholds can only be made by upgrading. The outline round each of your farms shows what it would become (dimmed when you can't yet), and the picker shows 🔒 until you have a workshop. Every sheep earns a little gold all the time. **Hunters** wake after 12 seconds and run with WASD: a 🐺 **wolf** bites with I J K L (or by running into a farm; a bite a second) and sprints with **Space** (2 s, every 10 s); a 🐻 **bear** is slower than a wolf and doesn't sprint, but tears through farms (three bites' worth at a time, three times a second: a fortress lasts about a second), and the computer's bears hunt down campers (a sheep that has stayed within three tiles of one spot for 20 seconds counts as 20 steps nearer, so bears cross the map for it); a 🦈 **shark** only swims (in the sea and under plank bridges), is quick there, doesn't bite farms (so a farm built on a bridge blocks it completely: it can't swim under one), and snaps up a sheep right at the water's edge (one tile away, like any hunter; or on a bridge it's under); a 🐉 **dragon**, the mystical beast and the most dangerous hunter of all, flies over rocks, trees, water, lava and open sky (only farms stop it), breathes fire that burns farms up to two tiles off (four bites' worth, three times a second, so a stone fold goes in one breath), and like the bear hunts down campers; only an electric fence slows it. A hunter catches a sheep it runs over or one right beside it (a snap, so there's no perfect hiding place), and drags it to its den: a fenced **pen**. Any free sheep that walks onto a penned sheep sets it free (safe for 2 seconds, and it flickers). The flock wins if any sheep is still free when time's up; the hunters win by penning them all. **Maps** (made fresh each round from a seed, and checked so every den and home joins up and every open tile is somewhere a land hunter can stand on or next to): 🌼 Meadow 44 × 32, 🌲 Pine Wood 46 × 34, 🏞️ Two Rivers 52 × 36 (land hunters can't swim: plank bridges one tile wide are for sheep only, fords three wide let them across), ❄️ Snowbound Hills 54 × 38 (deep snow slows everyone), 🌋 Ember Badlands 60 × 40 (lava and ash), and three bigger ones: 🦈 Shark Bay 64 × 44 (the sea down one side, a bay, and an inlet four wide that sharks swim right up, under the crossings, which are all three wide), 🌾 Great Plains 80 × 56 (the biggest: groves, ponds and long grass) and 🏝️ Archipelago 72 × 50 (islands in a shark sea, every one joined to the others by plank walks three wide that sheep and hunters can both cross). Sharks only come on the two sea maps, start in the open sea, and homes there keep three tiles from the water. Nothing in the way (rocks, trees) is ever put on a bridge, so a crossing is never blocked. Seven more worlds come with round 4: ☁️ **Cloud Kingdom** 70 × 48 (cloud islands in open sky joined by cloud bridges), 🏔️ **Mountain Summit** 66 × 46 (a snowy mountain top with sheer drops all round, crevasses with ice bridges, rocky outcrops and deep snow), 🌈 **Rainbow Road** 72 × 50 (rainbows five wide arching between cloud platforms over the sky), 🪙 **Gold Mountain** 66 × 46 (golden crags, a canyon with bridges, and gold nuggets), 💎 **Crystal Caverns** 64 × 44 (winding caves grown like a living thing, glowing crystals, underground lakes, mud), 🌙 **Moon Craters** 70 × 48 (moon dust, crater rims with a way in, a deep rille with bridges) and 🐉 **Dragon's Lair** 72 × 50 (a hoard of gold ringed by a lava moat with four crossings). Open sky and chasms ("void") stop everything that walks; only a dragon crosses them. **Gold nuggets** lie about on Gold Mountain and in the lair's hoard: a sheep that steps on one gets 5 gold (online, everyone sees it vanish). The bear was redrawn: round ears with pink insides, a pale muzzle and nose, a dark spine and a shoulder hump, and paws with cream claws; the dragon is drawn in twice the detail of the other animals (32 dots across instead of 16): a red body shaded down one side, gold plates down its back, swept-back horns, glowing eyes, a spade-tipped tail and orange bat wings with dark finger bones and scalloped edges, which it raises and spreads as it flies; its shadow, in the dragon's own shape, falls on the ground below it, and it breathes flames when it attacks. **Levels** (played as a sheep; winning one opens the next, kept per hero as `flockLevels`), each 3 minutes: 1 Meadow (10 sheep against 2 wolves), 2 Pine Wood (9 against 3), 3 Two Rivers (9 against 4), 4 Snowbound Hills (8 against 4), 5 Ember Badlands (7 against 5), 6 🐻 Bear Woods (Pine Wood, 9 against 2 wolves and a bear), 7 Shark Bay (9 against 3 wolves and 2 sharks), 8 Great Plains (9 against 4 wolves and a bear), 9 Archipelago (9 against 3 wolves, a bear and 2 sharks). They were balanced by playing the computer against itself (the flock wins about every time on level 1, 8 in 10 on level 2, 3 in 4 on level 3, about half on levels 4 and 5, about 1 in 3 on levels 6 and 7, and 1 in 4 on levels 8 and 9, before you add your own skill; the computer's sheep camp at home, so bears catch most of them). **Rounds 2 and 3**: winning level 9 opens round 2, the same nine places again with a wolf more and a sheep fewer in each; winning its last opens round 3, with two hunters more (the second of the level's own kind: a bear in the bear levels, a shark in the shark ones) and two sheep fewer (never more than 8 hunters: past that, a sheep fewer instead; never fewer than 3 sheep). **Round 4** (opened by winning round 3's last) goes to the seven new worlds, harder again and with dragons: Cloud Kingdom (7 sheep against 4 wolves and a dragon), Mountain Summit (7 against 4 wolves and 2 bears), Rainbow Road (7 against 5 wolves and a dragon), Gold Mountain (6 against 4 wolves, 2 bears and a dragon), Crystal Caverns (6 against 5 wolves and 2 bears), Moon Craters (6 against 4 wolves, a bear and 2 dragons) and Dragon's Lair (5 against 3 wolves, a bear and 3 dragons); the computer's own flock lasts only 30 to 50 seconds in them. That's 34 levels in all, kept in the same `flockLevels`; the list shows each round under its own heading, and a round not yet open as one locked line. The later rounds are meant for people: the computer's own flock almost never survives them. **Free play**: play as a sheep, wolf, bear, shark or dragon (sharks on the sea maps), 1–16 sheep, any mix of wolves, bears (up to 4), sharks (up to 4) and dragons (up to 3) up to 8 hunters, any of the 15 maps, 2, 3 or 5 minutes. **⛶ Full screen** (or **F**): the game fills the screen (the browser's own full screen where it allows it, otherwise the window, as on an iPhone), shows as much of the map as fits, and puts the touch pads over the bottom corners; ✕, F or Esc goes back. Messages (what just happened, and tips like "Tap again to clear your farm") show in their own line just above the map, never over it, in full screen too. On a computer up to 60 × 40 tiles show at once and bigger maps follow you; on a phone the map follows you in a 20 × 15 window; hold the arrow pad to walk, tap the build (or bite) pad. If your sheep is penned the round carries on (wait for a rescue, or ⏩ ×4). **↺** starts the round over at any time. **🌐 With friends** (online, up to 6 people): one person makes a game and gets a four-letter code; the others type it in to join. Everyone picks what they'll play (sheep, wolf, bear, shark or dragon) and the host picks the map, the numbers and the length, then starts it for everyone; the computer plays every animal nobody picked, and there are always at least as many of each as people want to play. It runs over Supabase Realtime (presence for who's in the room, broadcast for the rest; nothing is stored in the database and no migration is needed): every screen builds the same map from the round's seed, the host's screen runs the game and sends where everyone is about 7 times a second (the farms only when they change, and every 2 s anyway), and the others send what they're pressing. Other people's animals have their names over them. Someone who leaves for more than 5 seconds is replaced by the computer; if the host leaves, the round ends for everyone. Each person's score counts as free play. Online rounds can't be paused, and the host's screen has to stay open. The computer's sheep build two rings of farms round their homes with a door in each, shut the door when a hunter comes near and open it again once the hunters are well away, mend the walls from inside, spend spare gold on a workshop in the middle of home (from the doorway; with a farm there no hunter fits inside) and then on upgrading their weakest inner walls, run for somewhere the hunters can't reach first, and go to set penned friends free when they can get there well before a hunter; its hunters take the cheapest way to a sheep (counting the bites through farms and the deep ground) and spread out to come at it from more than one side. Score: for a sheep, how long you were free, surviving, how much of the flock survived, the gold you earned and 1.5 for every sheep you set free; for a hunter, sheep you caught (and the pack caught), farms broken, and a bonus for penning the lot early; both times the odds (1 for 10 sheep against 4 wolves, a bear counting as 2 wolves and a shark 0.8; up to 2 when they're against you, down to 0.3 when they're for you). A level counts as won with the flock free at the end and a score of at least 3.
- **Partner bonus.** Whatever XP one of you earns alone (training games, the arena, story scenes you play on your own, exercise at home), the other gets a quarter of it too; the summary in the feed says so ("Mika gets 13 XP too"). Training games and the arena also bring the shared village resources (the arena wool and honey for the critters caught).
- **Tower Defense** (`src/lib/adventure/defense.ts`, screen `DefenseGame.tsx`): a 24 × 15 grid of grass with trees, boulders and ponds. Monsters come out of the cave on the left and walk to your gate on the right, passing flags 1, 2 and 3 in order, always the shortest way round whatever's in their path (the dotted line shows where they'll go). Towers go on the grass and block the way, so you build a maze around the flags to make them take the long way past your towers; the game won't let you seal the way completely (or trap a monster). Towers cost gold, which defeated monsters drop (plus a bonus for each wave cleared, and +5 for calling the next wave early). **Pebble** (5: cheap, a little damage, good for mazes), **Arrow** (15: steady damage, long reach), **Frost** (25: slows), **Shock** (30: a chance to stun), **Fire** (30: burns for a while), **Cannon** (45: splash damage), **Gust** (35: pushes monsters back along their way), **Barracks** (50: two soldiers who stand in the way and fight, holding monsters up, and come back after being knocked down), **Ballista** (60: huge, slow bolts from far away that go straight through armour). Tap a tower to raise it (twice) or sell it (70% back). Monsters: critters, quick runners, armoured brutes, swarms of little ones, and a boss every fifth wave; 20 lives. Speed ×1–×3 and pause; switching away pauses. **Five maps**, each opened by holding the gate to the last wave on the one before (kept per hero as `tdMaps`): the **Meadow** (20 waves), **River Crossing** (25 waves across a river with two fords; monsters 1.5× tougher, and **flyers** that fly straight from flag to flag over your maze, which cannons and soldiers can't touch), **Mountain Pass** (30 waves through gaps in rocky ridges, four flags; 2.1×, flyers and **ironclads**, so heavily armoured that only a ballista, fire, or big hits get through), **Haunted Marsh** (30 waves among pools and dead trees; 2.4×, with **healers** that mend the monsters round them, not themselves, and **splitters** that burst into two swarmlings), and **Dragon's Keep** (35 waves into a walled keep and out again, five flags; 2.6× and everything). Harder maps start with more gold, drop a little more, and score more (×1.5 up to ×3). The score (waves held, plus a bonus for lives left on a win, times the map's worth) trains your hero. The maps were balanced with a simulated player: a simple one wins the Meadow and the River, the Pass and the Marsh need a good maze, and the Keep needs a strong maze and plenty of ballistas.
- **The village** (`src/lib/adventure/village.ts` and `town.ts`; screens `Village.tsx`, `VillageMap.tsx`, `village-scene.ts` and `lot/LotView.tsx`): **the land is San Francisco** (`sf.ts`), a 15 × 15 map with each square about half a mile across, so the city's seven miles by seven fit, north to the top right. The Pacific runs down the west with Ocean Beach, the Bay wraps the north and east behind a seawall, and the landmarks stand where they really are and can't be built on: the Golden Gate Bridge (its deck running from the Presidio across the strait), the Bay Bridge into Yerba Buena Island's tunnel, Treasure Island, Alcatraz with its lighthouse and cellhouse, the Presidio's woods and old brick barracks, Lands End's cypresses, Golden Gate Park (the Dutch Windmill and its tulips, the Conservatory of Flowers, Stow Lake round its island), Alamo Square and the Painted Ladies, Dolores Park with its palms and Mission Dolores, Lake Merced, the woods of McLaren Park, Stern Grove and Glen Canyon, and the hills: Twin Peaks' two grassy summits, Mount Sutro under eucalyptus with the red and white Sutro Tower, Mount Davidson, Bernal Heights, Potrero and Nob Hill covered in little houses (a cable car at the foot of Nob Hill), Russian Hill with Lombard Street's hairpins, Telegraph Hill with Coit Tower, and Bayview Hill. Tap one to read about it. **The village starts in the Mission**, by Mission Dolores (where the city began in 1776): the hamlet's 16 **building plots** round it with a ring of 20 **fields** round them, and each time it grows it spreads a ring further across the city, plots nearer the middle and fields round the edge (12 + 12 more for a village, 24 + 16 for a town). The far west the town never reaches stays as sand dunes, as the Outside Lands were before the city was built on them. It's all drawn at an angle and **at true scale**: every plot on the map is drawn from its own lot, so it shows the same yard, paths, walls, windows, garden and furniture as when you go inside, under a roof in the building's style (a hipped roof with a chimney on a house, thatch on a cottage, a spire on the watchtower, battlements on the castle, a dome on the observatory, glass on the garden). **🏠 Roofs on / off** lifts every roof to look inside from the map. Roads run between the plots. Fields are lot-sized too and built from the same pieces: groves of trees (more each level), a fenced pasture with a barn and sheep, rows of hives among flower beds, a rocky hill with a mine and crystals, wildflower meadows, a pond with reeds, lilies and ducks. **Zoom and look about**: drag to move, pinch or scroll to zoom, or use ＋ / −, ⌂ (back to the village) and ⤢ (all the land). Each patch's picture is drawn once for each zoom and kept (`VillageMap.tsx`), so moving about stays quick. Past the edge of the map the ocean, the Bay and the dunes carry on and fade into the fog; grid lines show on the land, not the water. A bubble shows over a field that's at least half full, and each building's emoji floats over its roof once you're close enough to read it. Plots and fields are **colour-coded** by kind, with a key under the map (homes, workshops, training, learning, community, parks; timber, wool, honey and crystal fields; meadows and ponds): tap a colour in the key to pick those out. All the land the village can ever grow into is on the map from the start, as dunes in the dark until it's yours (the next stage's land a little lit, the stage after that darker). Tap a plot or field to choose it; its sheet shows its picture, and the build list shows a picture of every building (`village-art.ts`).
- **Growing the village.** Once 12 buildings stand, the **hamlet** can grow into a **village** (🪵 300 · 🧶 150 · 🍯 120 · 💎 40 · 🪙 150): 12 more plots and 12 more fields on new land to the east. With 24 buildings, the village can grow into a **town** (🪵 600 · 🧶 300 · 🍯 250 · 💎 100 · 🪙 300): 24 more plots and 16 more fields to the south. The land it can grow into next shows as wild woods on the map. Each stage brings new buildings (village: Bakery, School, Stables, Bathhouse, Town Hall, Observatory, Park, Fountain, Statue; town: Castle, University, Harbour, Colosseum, Great Oak, Museum), each with its own improvement inside, and room for more: two more houses each time (4, 6, 8), another of each workshop (sawmill, weaver, apiary, gem cutter), and more parks, fountains and statues. Plots and fields keep their numbers as it grows, so nothing moves. Four resources: 🪵 **timber** from groves, 🧶 **wool** from sheep pastures, 🍯 **honey** from beehives and 💎 **crystals** from the crystal cave (slow: they're rare). Fields fill up by themselves over 8 hours (a bar on each shows how full) and then wait: **Harvest** brings in everything ready, as much as the **storehouse** keeps (300 of each, 300 more per storehouse level, up to 3); what doesn't fit stays in the field. Where things go matters: a **flower meadow** makes the beehives beside it produce half as much again (and pastures a fifth more), and a **pond** helps the groves and pastures beside it by a quarter. Producing fields go up to level 3. A new village has a grove, a pasture, a beehive beside a meadow and a crystal cave, and some of everything. Buildings cost resources as well as the shared coins; the **sawmill**, **weaver**, **apiary** and **gem cutter** each add a quarter to one resource, and the older buildings (Cottage, Well, Garden, Library, Training Yard, Forge, Watchtower, Shrine, Market) still help both heroes. Villages from before the four resources were converted (farms became pastures, woodcutters groves, quarries crystal caves).
- **The owl and the alpaca** (`src/components/adventure/nature/`; questions and scoring in `src/lib/personality/`). Their questions are answered in **Your nature** (on the adventures page, and in each adventure's Heroes tab): pick 🦉 the owl or 🦙 the alpaca, answer, and the next question follows straight away; each shows how many are left. They never pop up on their own.
  - **The owl** asks philosophy questions and dilemmas (the runaway cart, the ring of invisibility, lying to the man at the door, Robin Hood, the lifeboat, unjust laws…). Each answer leans lawful or chaotic, and good or evil; together they place you on the **alignment chart** (Lawful/Neutral/Chaotic × Good/Neutral/Evil, with a dot where you are exactly). 24 questions.
  - **The alpaca** asks either/or questions for a **four-letter type** in the style of Myers-Briggs (E/I, S/N, T/F, J/P, with a bar for each pair), and how much sayings sound like you for your **Enneagram** type and wing (for example 4w5). 32 + 36 questions, asked so every part fills in evenly. Written for wheet, for fun: not the official tests.
  - The answers belong to **you, not to an adventure**: the results are the same in every adventure (`personalities` table, one row per person). They're **private** unless you switch on sharing; then the friends you're on adventures with see them in their Heroes tab. "Start again" clears either set. Before the database file is run, answers are kept on the device and moved to the account once it's there.
- **Inside every building**, a little like The Sims (rules in `src/lib/adventure/home.ts`; screen `src/components/adventure/lot/LotView.tsx`). Tap a building on the map and **Go inside**: each stands on a 30 × 24 tile *lot*, the building on a lawn with a path to its door, seen **at an angle** (`lot/iso.ts`) on a canvas (`lot/LotCanvas.tsx`) that you can **zoom** (pinch, the mouse wheel or ＋/−; ⤢ shows the whole lot), **move about** (drag with one finger when nothing is being placed, two fingers, or the right mouse button) and **turn** (↺ ↻). **Walls: Up / Cutaway / Down**: with Cutaway, walls in front of rooms are cut down so you can see in, as in The Sims. A new house has five rooms (living room, kitchen, bedroom, bathroom, study) with doors and windows; other buildings are one room in their own style.
  - **Four levels**: a **basement**, the **ground floor**, a **second** and a **third floor** (the buttons above the lot). The basement is earth until you dig out a floor; upper floors go over rooms on the floor below; **stairs** (straight or spiral, in *Doors & stairs*) join them, with the floor left open above them.
  - **Build mode** tools: **Things** (a catalogue of about 140, in twelve kinds: *Doors & stairs, Living, Kitchen, Bathroom, Bedroom, Lights, Decor, On walls, Kids, Exercise, Garden*, and *Improvements* for that building; pick one, turn it, choose its colour, then tap or drag where it goes; tap something to drag it elsewhere, turn it, recolour it, hang it on the other side of its wall, or take it away for what it cost); **Room** (drag a rectangle: a floor with walls all round, joined to the walls already there); **Walls** (drag along the lines between tiles to build, repaint or take down walls: ten styles including picket fence and hedge, in 24 colours, a timber a piece; and **🪵 Mouldings**: drag along walls to put up a skirting board, crown moulding, skirting and crown, chair rail, picture rail, full trim or wainscoting (panels below a chair rail), in any colour, a timber a new piece and free to restyle, drawn on the room side of the wall, with just the skirting showing when walls are cut away; they're kept with the lot as their own layer, `trim`, and come down with their wall); **Floors & yard** (drag an area: eight floors in any colour, or lawn, wildflowers, gravel, paving, soil, sand, pond water or decking outside; take floor away upstairs or in the basement). **The workbench** (`Workbench.tsx`): with a workbench put in any building, design your own wallpapers and floors. Start from a pattern (stripes, checks, diamonds, herringbone, bricks, polka dots, zigzag, plaid, flowers), pick three colours, then tap or drag over an 8 × 8 grid of dots to paint it, watching it repeat beside; name it and make it (3 timber and a crystal; changing it later is free, and every wall or floor using it changes too). The village keeps up to 24 patterns (`village.styles`), and they show in the wall, room and floor pickers under **Your own**, for any building; a wall or floor names one by its place in the list (`X` or `U` and the place, in the usual two characters).
  - **Live mode**: your hero (with a little marker) **walks** where you tap, the shortest way round walls and furniture, through doors and archways and up and down stairs (`findPath`); tap something to walk over and use it (exercise things start a workout; beds, sofas, the stove, the bath and so on get a little reaction). Your friend's hero wanders about too.
  - **The pictures** are little 3D models (`lot/models.ts`: boxes, cylinders, cones, balls, discs, slanted panels, poles and flat details, shaded and outlined by `lot/render.ts`), so things turn properly and look the same in the catalogue (`lot/Thumb.tsx`) as on the lot; doors, windows and pictures are drawn on the wall's face. Floors and walls have their textures (planks, tiles, brick, logs, hedges…), lights glow, and everything is drawn back to front.
  - **Comfort and what a home needs**, **exercise** and **improvements** work as before, on every floor: furniture adds comfort, and each of the eight things a home needs that a house has adds 4 more (*Sleep, Cook, Wash, Eat, Relax, Fun, Light, Garden*); exercise things train an attribute (each player once every 3 hours); improvements make their building work better (storage, field output, XP, coins, faster training).
  - Lots are only stored once someone changes them, each level's floors and walls as short run-length coded strings. Lots from before levels (one floor, walls on tiles) were rebuilt as new lots with everything that had been bought moved in, and houses from before lots were moved into the new house. Both players can change everything; improvements and exercise things show in "What's happened", the rest doesn't, to keep the feed readable.
- **What's happened.** Every move by either player is written to the adventure's log, with that player's hero beside it (Together scenes name both players' choices) (and your friend is notified, one notification per adventure until read). The game lives in one row per adventure (`adventures.state`, a JSON document); each move is checked by the same rules on both sides (`applyAction` in `src/lib/adventure/state.ts`) and saved with a version number, so two moves at the same moment never overwrite each other (the second is replayed on top of the first).

### Chats in blocks

One tap on a block opens everything about it, over the calendar:

- **Your own block** (Free time or an event) opens straight in the editor. Its chat is at the bottom, under the form, with its own message box; for an event, who's in is shown there too.
- **A friend's block** opens a window with when and where, "I'm in" / "Can't make it" for events, and the chat at the bottom. A friend's free time opens the same window from the list that appears when you tap their faces.

- Comments go to **everyone** who can see the block. A weekly repeat has a separate chat for each week, like its RSVPs.
- The **To** choice next to the message box sends a message **privately** to one person instead. Private messages appear in the same list in a gold dashed box marked "to …", and only the two people can see them. You can write privately to someone taking part in the block: its host, someone it was shared with by name or through a group, or someone who answered or wrote in its chat. You can always answer someone who wrote to you first, and the host can write to anyone the block is shared with.

Links to a block (from a notification, a quoted message, or an old `/e/…` page link) open the calendar with that block open: the editor for your own (scrolled to the chat), the window for a friend's. A private-message notification sets the message box to answer that person.

### Private messages

The permanent one-to-one conversations, separate from the chats in blocks: one per pair of connections, reachable from **Messages** in the menu under your name (top right; the number on your name counts unread messages and notifications), from the Messages section on your profile page, from the adventure page (with **Chat with Mika** for your adventure friend) and from Connections. Opening one from a block attaches that block as a quote to the next message, so the other person knows what it is about. The quote is written by the database from the real block; only the two people can read the conversation.

### Live updates

The browser subscribes to row changes through Supabase Realtime, which applies the same row-level security per subscriber. On any change, the affected data is refetched.

---

## Where things are in the code

```
supabase/migrations/     The database: tables, security rules, triggers. START HERE for any rule change.
  …100_schema.sql          tables
  …200_functions.sql       the visibility rule, connection logic, notification triggers
  …300_policies.sql        row-level security and grants
  …400_rpc.sql             functions the app calls (connect, mutuals, invites)
  …500_storage_realtime.sql  avatars bucket, realtime
  2026111400…_direct_messages.sql  private messages (added later; see "Updating the database")
  2026111500…, 2026112600…   saved places; event pictures and hidden places
  2026112800…_activities.sql activities, place types, ideas on Free time, "I'm up for it"
  2026113000…_adventures.sql adventures for two: the game, its log, notifications (2026120100…: they start straight away)
  2026120200…_find_people.sql finding people by phone number, requests to connect

src/lib/                 Logic with no screens in it (all unit-tested)
  constants.ts             product settings: hours shown, snap, weeks ahead …
  time.ts                  time zones, formatting
  recurrence.ts            weekly repeats
  calendar/intervals.ts    overlap, snapping, drag maths, stacking
  calendar/model.ts        rows → what the calendar draws
  audience.ts              the "Shared with" list: everyone, groups, people
  contacts.ts              phone numbers from the phone's contact picker (Android)
  activities.ts            place types, the idea library, ideas on Free time, suggestions
  adventure/               the adventure game's rules: attributes, heroes, skills, levels, bond, story,
                           village and fields (town.ts, village.ts), the moves (state.ts), the arena engine, the training games
  themes.ts                the designs and how the chosen one is applied
  event-picture.ts         where event pictures are stored
  data/                    reading and writing Supabase (one file per area)
  supabase/                Supabase clients (browser, server, admin) and the request proxy
  auth/dev-login.ts        the test sign-in

src/components/
  calendar/                week grid, day view, editor, quick look, sharing picker, invite dialog, drag gestures
  messages/                private conversations and the inbox
  places/                  managing saved places
  activities/              activities manager, idea picker, ideas on Free time, the Ideas browser
  adventure/               the Adventures page: list, hero picker and art, story, arena, training, village, skill tree
  event/Chat.tsx           a block's chat (comments and private messages), shown in the editor and in calendar/EventPeek.tsx
  connections/, profile/   those pages (connections/FindPeople.tsx: invite by phone number, contacts, requests)
  shell/                   header (with the menu under your name), notifications, help, first-run welcome
  ui/                      buttons, dialogs, avatars, pixel icons
  mara/                    the Mara design's pixel art, the mara-and-alpaca scene, the mara icons and the curious peeking mara
  bulldog/                 the Bulldog design's pixel bulldog and its scene
  vintage/                 the Vintage design's cuckoo clock scene
  designs/                 the landscape scenes and props for Sunset, Noir, Flowers, Winter, Fall, Summer and Beach; the designs' own logos and help-button pictures

src/app/                 Pages (thin: they mostly render one component)
  (app)/                   signed-in pages: calendar, e/[id], connections, profile, adventure
  login/                   sign-in page and its server actions
  i/[token]/               public invite preview
  globals.css              the theme: colours, tiles, beams

scripts/seed.ts          demo data
tests/                   see "Tests"
public/sw.js             service worker (installable app); public/offline.html is its offline screen
```

`AGENTS.md` is a note that Next.js adds for AI coding tools; it can be ignored.

---

## Changing things

- **Hours shown, snap interval, how far ahead the calendar goes, invite lifetime:** `src/lib/constants.ts`.
- **Colours and the retro look:** the tokens at the top of `src/app/globals.css`. Blue/green/gold are defined once and used everywhere.
- **A new design:** add it to the list in `src/lib/themes.ts` and give it a `:root[data-theme="…"]` block of colours in `src/app/globals.css` (copy the "Light" block). The Profile page lists it automatically.
- **The mara and alpaca pixel art:** `src/components/mara/sprites.ts` (each picture is rows of letters, one per pixel). The scene's timing is in `src/app/globals.css` (search for `ms-`). After changing the mara's face, `npx tsx scripts/make-icons.ts` redraws the app icons.
- **Event icons** (the favourites row and the longer list in the editor): `src/lib/event-icon.ts`. The default is wheet's own green open door.
- **Interface icons:** each is a 12×12 bitmap in `src/components/ui/PixelIcon.tsx`. App icons and the favicon (the line-drawn mara face, from `src/components/mara/icon.ts`): `npx tsx scripts/make-icons.ts`.
- **The adventure game** (all in `src/lib/adventure`; nothing needs a database change):
  - *More story:* add scenes to `SCENES` in `story.ts` and point a `next` at the first one (the last scene's outcomes have `next: null` for now). A scene is for one player (`who: "first"`, whoever started the adventure, or `"second"`), played alone, with a `result` for each answer and a `next`; or for both (`who: "both"`), with `textFor` each player if their words differ, answers for each (`role`), and `outcomes` chosen by the two answers (which can set `flags` for later, like `rook`). Answers can set a `road` and need a `together` amount. In the words, `{animal}`, `{friend}` and `{friendAnimal}` are filled in for each reader. Rook's name is only in the story's words.
  - *A hero:* add it to `HEROES` in `heroes.ts` (two primary attributes, two secondary, one weakness) and its 16×16 picture to `src/components/adventure/hero-art.ts`.
  - *A skill:* add it to `SKILLS` in `skills.ts`; what an active skill does in the arena is in `triggerSkill` in `arena.ts`.
  - *A building:* add it to `BUILDINGS` in `town.ts` (its cost in coins, wood, stone and grain; `max` for more than one, `maxLevel` to raise it, `boosts` for the fields).
  - *A field kind:* add it to `FIELDS` in `village.ts`. *A thing for inside a building, a floor or a wall style:* add it to `ITEMS`, `GROUNDS` or `WALLS` in `home.ts` (a thing's `comfort`, `tags` for what a home needs, `tint` if it comes in colours, `workout` or `improve`), and give it a model in `MODELS` (or, for things on walls, a picture in `WALL_ART`) in `src/components/adventure/lot/models.ts` (a short list of shapes; the tests check every thing has one). Each field's output per level is its `rate`, what it helps beside it `helps`; how long fields take to fill is `FILL_HOURS`; storage is `capacity`.
  - *A training game:* write its rules in `minigames.ts`, its screen in `src/components/adventure/Training.tsx`, and its name, what it trains and what it brings the village in `games.ts`. Dual N-Back's timing (three seconds a turn) and number of matches are at the top of its part of `minigames.ts`.
  - *Balance* (XP per level, how fast training works, arena speeds, coins): `progression.ts`, `state.ts`, `arena.ts`. The unit tests in `tests/unit/adventure.test.ts` check the rules.
- **A database rule:** add a **new** file in `supabase/migrations` (never edit one that has already been applied to the live database), add a test in `tests/db`, then apply it (SQL Editor, or `npm run db:push`).
- **More countries for phone numbers:** `src/lib/phone.ts` and the `+1` shown on the sign-in form.

---

## Security and privacy checklist

How wheet keeps things private, and what to keep an eye on as the site owner.

**Built in (checked in the tests):**
- Every table has row-level security: people only ever read what was shared with them, and someone signed out can read nothing except an invite link's preview (inviter's name and picture, the event's title, time, description and picture; never where it is or who's going).
- Personality answers (the owl's and the alpaca's) are readable only by their owner, and by adventure partners only if the owner switches sharing on.
- Phone numbers stay in Supabase's sign-in table. Nobody is ever shown anyone's number; "Find people" only answers for whole numbers you already have, for people who allow it, up to 3,000 a day.
- Keys stay on the server: only the database address and its public key reach browsers. The repository is public, so keys must only ever be in Vercel's Environment Variables (never in a file in the repository).
- Server functions (place and event search, Maps links, sign-in) check you're signed in; Google searches stop at the monthly cap.
- Invite links are random (about 70 bits), last 30 days and can be switched off. Pictures are stored under random names; anyone given a picture's exact address can see that picture.
- Links from event listings are only ever web addresses. Nothing people write is turned into a link or raw HTML.

**Your settings to keep right:**
- Vercel: `DEV_LOGIN_ENABLED` stays `false` (while it's `true`, anyone can sign in as anyone with the dev code). `/setup/check` shows "not found" while it's off.
- Supabase → Authentication → **Rate Limits**: keep the limits on texts and sign-ins (they stop people guessing codes and running up Twilio bills). **Test Phone Numbers**: give them a "valid until" date and remove them when you're done; anyone who knows a test number and its code can sign in as that test account, and see whatever its connections share with it, so don't leave a test account connected to your real one.
- Twilio: Fraud Guard on and a spending alert. Google Cloud: the key restricted to Places API (New), with the daily quota from Step 6.

## Troubleshooting

**First stop: open `/setup/check` on your site** (for example `https://your-site.vercel.app/setup/check`). It tests every setting and says in plain words what is done, what is still to do, and what is broken. It shows no keys or codes, and it is only available while test sign-in is on.

| What you see | Likely cause and fix |
| --- | --- |
| "Almost there" setup page | The Supabase environment variables are missing in Vercel. Add them and redeploy. |
| "The Supabase address looks wrong" or "Could not reach Supabase" | `NEXT_PUBLIC_SUPABASE_URL` in Vercel isn't your project's address. It should look like `https://abcdefgh.supabase.co`. Fix it and redeploy. |
| "Supabase refused the key" or "SUPABASE_SECRET_KEY is missing" | `SUPABASE_SECRET_KEY` in Vercel must be the **secret** key (`sb_secret_…`), not the publishable one. Fix it and redeploy. |
| "The database tables are not set up yet" or "database error while creating the account" | The five database files haven't all been run, or not in order (step 1.2). |
| "Couldn't load your profile" after signing in | Same as above if the site is brand new; otherwise a connection problem. Sign out and in again after fixing. |
| Any other "Dev login failed: …" | The rest of the message is Supabase's own wording. Check that the Email provider is still enabled in Supabase. |
| "Phone sign-in is not switched on yet" | The Phone provider isn't enabled in Supabase (step 4). Until it is, only the dev code works; password sign-in also needs it. |
| "The text message could not be sent. Site owner: …" | The rest of the message says why, for example a Twilio trial account, a Twilio compliance profile that is not approved yet, a wrong SID or token, or a blocked country. Full detail is in Supabase → Logs → Auth and in Twilio → Monitor → Logs → Errors. To get back in meanwhile, set `DEV_LOGIN_ENABLED` to `true` and redeploy. |
| The code never arrives | Twilio account still in trial, or out of credit. Check **Monitor → Logs** in Twilio and **Authentication → Logs** in Supabase. |
| Signed in but the calendar says it could not load | The migrations weren't all run, or not in order. Re-run step 1.2. |
| Changes by friends don't appear until refresh | The last migration file (`…500_storage_realtime.sql`) wasn't run. |
| Profile picture upload fails | Same: the last migration file creates the storage bucket. |
| Invite links point to the wrong address | Set `NEXT_PUBLIC_SITE_URL` in Vercel and redeploy. |

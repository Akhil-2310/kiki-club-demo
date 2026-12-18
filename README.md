# Kiki Club — members app prototype

A Next.js prototype of London's invite-only sublet club, themed to match kiki.club. Members host their room or
home while they travel, or stay in a real London home while they settle in. Kiki matchmakes every stay, both
sides sign one sublet agreement, and the guest pays deposit + rent to Kiki.

**🎬 Demo video:** [youtu.be/6kDDbfxh9cc](https://youtu.be/6kDDbfxh9cc) · **Live demo:** [main.d3hrylh4zemi64.amplifyapp.com](https://main.d3hrylh4zemi64.amplifyapp.com)

> [!IMPORTANT]
> **Disclaimer.** This is an unofficial, independent prototype. It is not made, endorsed or operated by Kiki Club.
> The Kiki Club name, logo, brand, product concept and all related trademarks and intellectual property belong
> entirely to Kiki Club and its owners. I claim no ownership of, or rights in, any of it. The logo files in
> `public/brand/` and the favicon are Kiki Club's and are included only to show what the prototype could look like.
> All members, homes, messages and reviews in the demo are fictional. If you represent Kiki Club and would like
> anything changed or removed, please open an issue and it will be taken down promptly.

Built with Next.js 16 (App Router, Cache Components, Server Actions), TypeScript and Tailwind CSS v4.

## Run it

Needs Node 20+ and a Postgres database (local or hosted — Neon, Supabase, RDS all work).

```bash
npm install
cp .env.example .env.local      # then set DATABASE_URL
npm run db:setup                # apply migrations + load demo data
npm run dev
```

Open http://localhost:3000.

Local Postgres via Homebrew: `brew install postgresql@14`, start it with
`pg_ctl -D /opt/homebrew/var/postgresql@14 start` (or `brew services start postgresql@14` to run it at login),
then `createdb kiki`.

## Database

Postgres via [Drizzle ORM](https://orm.drizzle.team) and the `postgres` driver.

| | |
| --- | --- |
| Schema | `db/schema.ts` (members, listings, matches, reviews + enums and indexes) |
| Client | `db/index.ts` (reads `DATABASE_URL`) |
| Migrations | `db/migrations/` — after editing the schema run `npm run db:generate`, then `npm run db:migrate` |
| Reads | `lib/db.ts` · writes: `lib/actions.ts` (transactions + row locks where host and guest can act at once) |
| Demo data | `npm run db:seed` replaces everything with `lib/seed.ts` |
| Browse data | `npm run db:studio` |

## What's in it

| Feature | Where |
| --- | --- |
| Landing: hero, new homes (locked), how it works, Kiki math calculator, guarantee, reviews, FAQ | `/` |
| Join with an invite code (or a shareable `/join?code=…` link) | `/join` |
| Apply without a code (waitlist, optional video/slides link) | `/apply` → `/status` |
| Browse rooms & whole homes, filter by type / area / move-in month, sorted "best for you" with trust hints | `/club` |
| Interactive map: price pins, hosts in your circle, where your friends live, list follows the map | `/club/map` |
| Place page with Kiki's mutual-friend note about the host, guest book and a request form | `/club/listings/[id]` |
| Member profiles: what you share, how you're connected, guest book, standing tier, "I know them" | `/club/members/[id]` |
| Edit your profile: hometown, uni, life chapters, regular spots, wishlist, interests | `/club/profile` |
| Your circle: radial graph of friends and friends-of-friends, people you might know | `/club/circle` |
| Messages: one chat per match with Kiki in it, plus direct messages; updates live | `/club/messages` |
| List a room or home, with a price suggestion from your rent | `/club/host` |
| Matches: requested → Kiki intro → both agree → sign → pay deposit & rent → confirmed → guest book | `/club/matches/[id]` |
| Your invite code + friends you've vouched for | `/club/invite` |
| Team desk: waitlist review, intros pre-written from what people share, stats | `/kiki` |

### The trust layer

`lib/affinity.ts` builds one graph of the club from three things: friendships members add (`connections` table),
who vouched for whom, and guest book entries (stays). From that it works out, for any two members:

- what they have in common: hometown, overlapping life chapters ("both in Paris in 2017"), university, regular spots,
  a friend who goes to a place on your wishlist, interests;
- mutual friends and the shortest chain between them;
- a trust anecdote from the guest book, preferring entries written by someone you know.

`mutualFriendNote()` turns those facts into the message Kiki shows, e.g. *"Emma wants to stay in your home! You both
grew up in Ponsonby, studied in Paris in 2017…"*. It's plain code today; the planned AI version can take the same
facts and write the note in Kiki's voice. Standing tiers (New Kikier → Regular → Local → Legend) come from hosting,
staying, guest book entries, vouching and connections, in `standing()`.

The graph is built in memory per request, which is fine for thousands of members. At larger scale, precompute circles
in a background job or move them to a graph store.

### Map

MapLibre with free OpenFreeMap vector tiles (OpenStreetMap data, no API key), recoloured in Kiki's palette in
`app/club/map/map-explorer.tsx`. Listings store an approximate `lat`/`lng` near their area (`lib/geo.ts`), never the
exact address. The map's Web Worker is copied to `public/maplibre/` by `npm install` (`scripts/copy-map-worker.mjs`).

## Database on AWS

The demo database is **Amazon RDS for PostgreSQL 17** (`kiki`, `db.t4g.micro`, London `eu-west-2`). Its connection
string lives only in `.env.local` (the local Postgres line is kept there, commented out, to switch back).

- **Access:** the `kiki-db` security group only allows port 5432 from approved IP addresses. If you're on a new network:
  `aws ec2 authorize-security-group-ingress --region eu-west-2 --group-name kiki-db --protocol tcp --port 5432 --cidr $(curl -s https://checkip.amazonaws.com)/32`
- **Stop between demos** (storage still billed; AWS restarts it after 7 days):
  `aws rds stop-db-instance --region eu-west-2 --db-instance-identifier kiki`, then `start-db-instance` before the next demo.
- **Reset demo data:** "Reset demo data" on the team desk, or `npm run db:seed`.

## Demo accounts

| Email | Who | Good for |
| --- | --- | --- |
| `sam@example.com` | Sam, member (hosts and stays) | Emma's request with the mutual-friend intro, chats, map, his stay at Ruby's |
| `emma@example.com` | Emma, new member | The guest side of the same match |
| `ruby@example.com` | Ruby, host | Hosting Sam over Christmas |
| `team@example.com` | Kiki team (staff) | Team desk: approve the waitlist, make intros, reset demo data |

Every seeded account (including Tilly at `tilly@example.com`, who's on the waitlist) uses the demo password from
`DEMO_PASSWORD` in `.env.local` (pick any value; it's applied when the demo data is seeded). With `DEMO_MODE=true`, `/signin` also shows one-click
buttons for the four accounts above. Invite code `SAM-K1K1` creates a brand-new member with their own password.

## Where to change things

- **Theme** — colour tokens and fonts in `app/globals.css`; fonts loaded in `app/layout.tsx` (Nunito stands in for
  Kiki's rounded display face). The Kiki Club logo (merlot and white PNGs from kiki.club) lives in `public/brand/` and is used by `components/logo.tsx`; the favicon is `app/favicon.ico`. Swap in SVG versions from the Kiki team for sharper rendering.
- **Fees & deposit** — `lib/pricing.ts` (placeholder numbers: 10% host fee, 1-week deposit capped at £500, 7-night minimum).
- **Stats, FAQ, Instagram** — `lib/site.ts`.
- **Demo data** — `lib/seed.ts` (fictional members, friendships, places, guest book entries and chats).
- **Matching weights** — `affinity()` in `lib/affinity.ts`; tiers in `TIERS`.

## Prototype shortcuts to replace before launch

- **Auth** — email + password (scrypt hashes, `lib/auth.ts`) with database sessions (`sessions` table; the cookie holds a
  random token, only its hash is stored). Still to add before launch: password reset, email verification, rate limiting
  on sign-in, and optionally Google/Apple sign-in. Set `DEMO_MODE=false` (or remove it) anywhere real.
- **Team desk** — staff only (`role = 'staff'` on the member). Make real staff accounts with that role.
- **Agreement** — clause wording in `app/club/matches/[id]/agreement.tsx` is placeholder; use Kiki's legal template and an e-sign provider.
- **Payments** — `payAction` just marks the stay paid. Integrate a real checkout and host payouts.
- **Photos** — Unsplash links only; add uploads.
- **Messaging** — the chat polls every 3 seconds. For real-time at scale use websockets or a hosted service (Pusher, Ably, Supabase Realtime) and add push/email notifications.
- **Connections** — "I know them" is self-declared. Consider confirming both sides, or importing from contacts/Instagram with consent.

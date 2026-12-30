# MIDUMAN

MIDUMAN is a middleman and escrow platform for location based tasks, called tickets.

A user who needs something done creates a ticket stating the need, the brief, the location where the ticket is to be executed, and the amount they are willing to pay. People in that location who have notifications on are alerted. Interested people show on the ticket as a count, and only the ticket creator can open a chat with each interested person, inside the ticket. Both sides agree a price in chat. The creator then pays MIDUMAN as escrow. When the ticket is marked successful, MIDUMAN releases payment to the executor and keeps its fee.

Example. A user in Victoria Island, Lagos needs someone travelling from FUTA, Akure to Lagos to bring a bag of clothes. The user creates a ticket for Akure, people in Akure are notified, they discuss the brief and agree a price, the creator pays escrow, and payment is released when the bag is delivered and confirmed.

## First version, demo prototype

This repository now contains a working mobile first web app prototype (Vite and React) that demonstrates the full ticket lifecycle end to end with seeded demo data persisted in browser localStorage.

### Run it

```bash
npm install
npm run dev
```

Production build check:

```bash
npm run build
npm run preview
```

### Demo flow to test

1. The app opens signed in as Ayotunde, creator of the FUTA, Akure to Lagos bag of clothes ticket. Open that ticket from Live tickets. Two executors are already interested.
2. As creator, start a chat with Tobi. Send a message, then use the Act as switcher in the header to become Tobi Adeyemi and reply. Note Tobi could not message first, only express interest.
3. In chat, either side proposes a price, the other side accepts. Other chats close automatically.
4. Switch back to the creator and pay into demo escrow. The breakdown shows agreed price, creator pays plus 7.5 percent, executor receives minus 7.5 percent, MIDUMAN keeps 15 percent in total.
5. Switch to the executor. Escrow funded proof is visible. Start work, then mark delivered with a proof note and the delivery code. The code is shown only to the creator once escrow is funded, so read it as creator first, or use 4821 for the seeded FUTA ticket.
6. Switch to the creator and confirm success to release the demo payout, or open a dispute instead and resolve it as MIDUMAN Admin from the header switcher (release, refund, or 50, 50 split).
7. Rate each other, then check Wallet for payout history, Alerts for notifications, and Admin for ledger totals.

Demo accounts: Ayotunde Akingbade (creator, Victoria Island), Tobi Adeyemi (executor, FUTA Akure), Funmi Ogunleye (Akure), Chiamaka Eze (Lekki), Ibrahim Musa (Abuja), Mrs Adebayo (diaspora creator, London), Segun Balogun (site engineer and QS, independent inspector, Lagos), Ngozi Obi (market runner, Ariaria Aba), Yusuf Bello (interstate traveller, Lagos to Abuja), MIDUMAN Admin.

### Real estate and construction tickets, Demo v1.3

Three categories, Property inspection, Construction supervision, and Materials and site verification, with ten create-flow templates: third-party project inspection, site progress report, materials verification, land verification visit, snagging and handover, artisan supervision day, BOQ review, rental inspection, fit-out supervision, and materials delivery confirmation. Headline seeded example: Mrs Adebayo in London needs an independent third-party inspection of finishes Nomik Ltd are doing on her Ikoyi project before she releases the next stage payment. Inspectors must declare any relationship with the contractor, and contractor staff cannot inspect their own project. Inspection is a visual report only, no title verification and no structural certification, see docs/RULES.md section 11. Returning demo browsers gain the new seeded tickets automatically through seed migration, no reset needed. Sign up also works and creates a Tier 0 account. Reset demo data from the footer or profile page.

### Responsive layout and 15 sample tickets, Demo v1.4

The layout fits screens from 320px phones to large desktops with no horizontal scrolling and no zooming needed, fluid type and spacing, 16px form fields so iPhones do not auto-zoom, 44px tap targets, safe-area bottom navigation on mobile, and carousels and the admin table scrolling only inside their own containers.

Seeded sample tickets are capped at exactly 15, covering daily MIDUMAN use cases: UK diaspora third-party inspection of Nomik Ltd finishes in Ikoyi, FUTA Akure to Lagos bag carry, interstate dispatch with park handover at Jibowu Lagos to Abuja, Ajah materials verification, Ibeju-Lekki land verification from London, Oniru snagging before handover, BOQ review, Ariaria Aba market sourcing and dispatch, FUTA transcript collection, used car inspection in Ikeja, Enugu wedding venue and caterer verification, elderly parent check-in and groceries in Akure, Alaba supplier verification, relocation apartment viewing in Lekki, and forgotten bag retrieval from an Abuja hotel. Thirteen are live, one is in discussion, one is price agreed, so the lifecycle is visible. Returning demo browsers migrate automatically, retired samples are removed only if untouched, and user-created tickets are never deleted.

### 7.5 percent fee, ticket media and anti-scam safety, Demo v1.5

MIDUMAN now charges just 7 and a half percent from each side, 7.5 percent from the creator and 7.5 percent from the executor, 15 percent in total, shown before you pay with no hidden charges. On an agreed 100,000 naira, the creator pays 107,500, the executor receives 92,500, MIDUMAN keeps 15,000. The fee covers escrow protection, media evidence records, dispute handling and verification checks. Stored demo escrows migrate to the new maths automatically.

Creators add brief photos when posting, performers add before, during and delivery proof media, and chat photos join the same record. Media is grouped by stage, Creator brief, Before, During, Delivery proof and Dispute evidence, with captions, uploader, timestamp and demo location stamp. Disputes and the admin queue show a creator versus performer evidence pack so images can be correlated to settle differences. Demo uploads are compressed in the browser and stored in localStorage only, production uses secure cloud storage.

Anti-scam features in the demo: escrow-first warnings, chat safety scanner flagging phone numbers, account numbers, WhatsApp or Telegram moves and pay-direct requests, verification tier value limits enforced on posting, interest and price agreement, delivery code plus proof photo for item and inspection tickets, contents declaration with required item photo, report ticket or user, block user, admin reports queue and flagged messages, trust score explained, new account caution labels, low-price and duplicate ticket warnings, and a Safety centre page.

### Live tickets mobile fit, Demo v1.6

Mobile layout hardening for the live tickets surfaces: feed cards are single column and fully inside the viewport at 320 to 430px, home live-ticket carousel slides are sized from the container with a small peek, category chips and filters stack or scroll internally, and ticket detail progress, media gallery, evidence pack, chat and fee rows fit phone width with no horizontal page scroll and no zoom needed.

### Button sizing and responsiveness, Demo v1.7

One button system across every page: small buttons 44px, standard 46px, large 50px, all sized to their label with balanced padding and centred wrapping text. Buttons no longer stretch into full-width slabs on mobile because they sit in a form stack or action row; only main form submits and the escrow money actions span the card. Paired calls to action, including See the Ikoyi example ticket and Browse property inspection tickets, share the row evenly with equal heights on phones and stack at natural width on the narrowest screens. I can attend to this sits label-sized under the conflict declaration. Chat Photo and Send, price proposal, report and block, admin resolve and session actions tile at natural width. Stats, location and category pickers tile two across on mobile, tier steps fit across the screen, and every page, home, feed, ticket detail, create, account, wallet, alerts, auth, admin and safety, fits 320px to desktop with no horizontal scroll or zoom needed.

### What is mock, what is real

Mock in this prototype:

- Auth. Demo accounts, no passwords, no phone one time code.
- Data. Seeded users and tickets in localStorage, one browser only.
- Escrow and payouts. `src/lib/payments.js` simulates funding, release, refund and bank verification. No real money moves.
- Notifications. In app list only, no push, email or SMS.
- Verification tiers. Displayed, value limits enforced in the demo, upgraded by demo bank and ID actions, no real ID check.
- Media storage. Compressed data URLs in localStorage, sample media are inline SVG placeholders. Production uses cloud storage with verified metadata.
- Location stamps on media. Demo label from the ticket location, not GPS verified.

Real logic already in place:

- Ticket lifecycle and status machine, creator only chats, interest counts.
- Price proposal and acceptance, closing competing chats.
- 7.5 plus 7.5 fee maths in one place, `feeBreakdown` in `src/lib/payments.js`.
- Delivery code check, dispute freeze, admin resolution, ratings, ledger records.
- Ticket media stages, dispute evidence pack, chat safety scanner, report and block queues.

### Next steps to production

1. Backend. Supabase Postgres with the tables in `docs/MVP_SCOPE.md`, row level security so only the creator can open chats and only ticket parties can read them, Supabase Auth with phone one time code, storage for proof photos, realtime for chat and notifications.
2. Payments. Implement the `src/lib/payments.js` interface against Paystack or Flutterwave from server functions only. Webhooks confirm escrow funding, transfers pay executors to name matched bank accounts, refunds return to the original method. Structure escrow with the licensed partner and Nigerian legal advice so MIDUMAN does not hold customer funds outside a compliant arrangement.
3. Trust. ID verification provider, value limits by tier, report and suspend tooling, audit log on every money and status change.
4. Launch narrow. One corridor first, for example FUTA Akure to Lagos student travel, recruit executors there before inviting creators.

## Documents

- [Product plan](docs/PRODUCT_PLAN.md). What MIDUMAN is, who it serves, how a ticket flows, and how money moves.
- [Platform rules](docs/RULES.md). Ticket rules, prohibited tickets, identity checks, disputes, refunds and safety.
- [MVP scope](docs/MVP_SCOPE.md). The first version to build, data model, screens, and what is deliberately left out.

## Status

Working demo prototype. No backend, no real payments yet. Payments will run through a licensed payment partner. MIDUMAN must not hold customer funds outside a compliant arrangement.

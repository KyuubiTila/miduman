# MIDUMAN MVP Scope

## 1. Form of the first version

A mobile first web app, installable as a PWA, so users get notifications and a home screen icon without app store delays. Native Android and iOS apps come after the model is proven with real tickets.

## 2. Must have features

Accounts.

- Sign up with name, phone, email, password and home location.
- Phone verification by one time code.
- Profile with photo, locations served, categories followed, rating and completed count.
- Payout bank details with account name check through the payment partner.
- ID verification flow for higher limits, can be manual review at first.

Tickets.

- Create ticket. Name, brief, category, execution location, destination where relevant, amount willing to pay, deadline, creator brief photos, contents declaration and required item photo for item tickets, tier value limit check, low-price and duplicate warnings.
- Ticket feed filtered by location and category.
- Ticket page showing brief, locations, offer amount, deadline, creator rating and interest count.
- Express interest button for executors. One interest per executor per ticket.
- Creator view of interested executors with profile, rating and tier.

Chats.

- Only the creator can open a chat, one per interested executor, inside the ticket.
- Text messages and photo sharing into the ticket media record. Chat safety scanner flags phone numbers, account numbers, off-platform apps and pay-direct requests.
- Price agreement action in chat. Executor proposes or creator offers, other side accepts, agreed price locks onto the ticket.
- System messages for key events, escrow funded, delivered, completed.

Escrow and payments.

- Creator checkout through the payment partner, card and bank transfer.
- Fee breakdown shown before payment, agreed price, creator fee, total to pay, executor receives.
- Escrow status on the ticket, visible to both sides.
- Release on creator confirmation or auto release after the confirmation window with proof.
- Refund and partial release actions for admin.
- Executor payout to verified bank account, payout history.

Completion and trust.

- Mark delivered with delivery proof media and delivery code entry. Proof photo required for item and inspection tickets, timestamped with location stamp.
- Creator confirm or dispute.
- Ratings and reviews both ways.
- Report user or ticket, block user, admin reports queue.
- Media gallery by stage and creator versus performer dispute evidence pack.
- Safety centre, escrow-first warnings, trust score explained, new account caution.
- Notifications, push, email, and SMS for money events.

Admin.

- User list, verification queue, ticket list, dispute queue with chat and evidence view.
- Payment and payout ledger, fee totals.
- Suspend user, cancel ticket, refund, partial release.
- Category and location management.

## 3. Data model outline

- users. Identity, contact, home location, verification tier, rating summary, status.
- payout_accounts. User, bank, account number, resolved account name, verified flag.
- locations. State, city, area. Users serve many locations, tickets have execution and destination locations.
- categories. Name, rules flags such as requires contents declaration.
- tickets. Creator, category, name, brief, execution location, destination location, offer amount, agreed price, deadline, status, interest count, accepted executor.
- ticket_interests. Ticket, executor, status, created time.
- chats. Ticket, creator, executor, status.
- messages. Chat, sender, body, attachment, system flag, created time.
- price_agreements. Ticket, chat, amount, proposed by, accepted by, status.
- escrow_payments. Ticket, creator, amount paid, creator fee, executor fee, partner reference, status, funded time, released time, refunded time.
- payouts. Executor, escrow payment, amount, bank reference, status.
- ticket_media. Ticket, uploader, stage (brief, before, during, delivery, dispute), caption, storage reference, location stamp, created time.
- reports and blocks. Reporter, reported user or ticket, reason, status, created time.
- delivery_proofs. Ticket, type, photo, delivery code record, location stamp, created time.
- disputes. Ticket, opened by, reason, evidence, decision, decided by, decided time.
- ratings. Ticket, rater, rated user, score, review.
- notifications. User, type, payload, channel, read flag.
- audit_log. Actor, action, entity, before and after, created time. Every money and status change is logged.

## 4. Ticket status machine

Draft to live. Live to in discussion when the first chat opens. In discussion to price agreed. Price agreed to escrow funded on payment. Escrow funded to in progress when the executor starts. In progress to delivered awaiting confirmation. Delivered to completed on confirmation or auto release. Any funded state to disputed. Disputed to completed, refunded or partially settled. Live or in discussion to cancelled by creator. Price agreed to cancelled if escrow is not funded within the agreed window.

No status change skips escrow. Completed is impossible without a funded escrow record, except admin recorded offline resolution with a written reason in the audit log.

## 5. Deliberately left out of version one

- Reverse tickets, I am travelling and can carry.
- Live map tracking.
- In app voice and video calls.
- Wallet balances for users. Money moves per ticket through the partner.
- Insurance products, subscriptions and featured tickets.
- Multi executor or team tickets.
- International tickets and multi currency.

## 6. Build order

1. Project setup, design system, auth and profiles.
2. Locations, categories, ticket creation and feed.
3. Interest, chats and price agreement.
4. Payment partner integration in test mode, escrow states, release and refund.
5. Delivery proof, confirmation, ratings and disputes.
6. Notifications and admin console.
7. Closed pilot in one corridor with manual oversight of every ticket.
8. Public launch in the pilot location, then expand.

## 7. Success measures for the pilot

- Tickets created per week and percentage that attract at least one interested executor.
- Percentage of price agreed tickets that fund escrow.
- Completion rate, dispute rate, refund rate.
- Time from ticket creation to first interest, and to escrow funded.
- Repeat creators and repeat executors.
- Fee revenue per completed ticket against support and payment costs.

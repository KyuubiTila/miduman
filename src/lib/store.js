// Demo data layer. Persists the whole database in localStorage so flows
// survive reloads. Production replaces this with Supabase tables plus
// row level security, keeping the same entity shapes (see docs/MVP_SCOPE.md).

import { useEffect, useState } from 'react';
import { REMOVED_SEED_TICKET_IDS, seedDb } from './seed.js';
import { feeBreakdown } from './payments.js';

const DB_KEY = 'miduman-demo-db-v1';
const SESSION_KEY = 'miduman-demo-session-v1';

export const uid = (prefix) =>
  `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

function loadDb() {
  try {
    const raw = localStorage.getItem(DB_KEY);
    if (raw) {
      const db = JSON.parse(raw);
      // Seed migration. Returning demo users keep their own data and
      // gain any newly seeded users, tickets, interests and alerts.
      const fresh = seedDb();
      if ((db.seedVersion || 1) < fresh.seedVersion) {
        ['users', 'tickets', 'interests', 'notifications', 'chats', 'messages', 'media', 'reports', 'blocks'].forEach((key) => {
          db[key] = db[key] || [];
          fresh[key].forEach((item) => {
            if (!db[key].some((x) => x.id === item.id)) db[key].push(item);
          });
        });
        // Refresh descriptive fields on untouched seed tickets so renamed
        // samples update. Tickets with any activity are left alone.
        const busy = new Set([
          ...(db.chats || []).map((c) => c.ticketId),
          ...(db.escrows || []).map((e) => e.ticketId),
          ...(db.disputes || []).map((d) => d.ticketId),
          ...(db.ratings || []).map((r) => r.ticketId),
        ]);
        fresh.tickets.forEach((seedTicket) => {
          const existing = db.tickets.find((t) => t.id === seedTicket.id);
          if (existing && existing.status === 'live' && !busy.has(existing.id)) {
            ['name', 'brief', 'category', 'executionLocation', 'destination', 'offerAmount', 'contentsDeclaration']
              .forEach((field) => { existing[field] = seedTicket[field]; });
          }
        });
        // Retire removed sample tickets only when untouched: still live, no
        // chat, escrow, dispute or rating, and only seeded interests.
        // User-created tickets and tickets with user activity always stay.
        const removable = (db.tickets || []).filter((t) =>
          REMOVED_SEED_TICKET_IDS.includes(t.id) &&
          t.status === 'live' &&
          !busy.has(t.id) &&
          (db.interests || []).filter((i) => i.ticketId === t.id)
            .every((i) => /^i-\d+$/.test(i.id)));
        if (removable.length) {
          const gone = new Set(removable.map((t) => t.id));
          db.tickets = db.tickets.filter((t) => !gone.has(t.id));
          db.interests = (db.interests || []).filter((i) => !gone.has(i.ticketId));
          db.notifications = (db.notifications || []).filter((n) => !gone.has(n.ticketId));
        }
        // Fee change migration, Demo v1.5. Recompute stored escrows at
        // 7.5 percent each side so old demo ledgers never contradict the
        // new breakdown. Matching payouts and refunds follow.
        (db.escrows || []).forEach((escrow) => {
          const old = { ...escrow };
          Object.assign(escrow, feeBreakdown(escrow.agreedPrice));
          (db.payouts || []).filter((pay) => pay.escrowId === escrow.id).forEach((pay) => {
            if (pay.kind === 'payout' && pay.amount === old.executorReceives) pay.amount = escrow.executorReceives;
            else if (pay.kind === 'payout' && pay.amount === Math.round(old.executorReceives / 2)) pay.amount = Math.round(escrow.executorReceives / 2);
            else if (pay.kind === 'refund' && pay.amount === old.creatorPays) pay.amount = escrow.creatorPays;
            else if (pay.kind === 'refund' && pay.amount === Math.round(old.creatorPays / 2)) pay.amount = Math.round(escrow.creatorPays / 2);
          });
        });
        db.seedVersion = fresh.seedVersion;
      }
      db.media = db.media || [];
      db.reports = db.reports || [];
      db.blocks = db.blocks || [];
      return db;
    }
  } catch {
    // fall through to seed
  }
  return seedDb();
}

export function useDb() {
  const [db, setDb] = useState(loadDb);
  const [currentUserId, setCurrentUserId] = useState(
    () => localStorage.getItem(SESSION_KEY) || 'u-ayotunde',
  );

  useEffect(() => {
    localStorage.setItem(DB_KEY, JSON.stringify(db));
  }, [db]);

  useEffect(() => {
    if (currentUserId) localStorage.setItem(SESSION_KEY, currentUserId);
    else localStorage.removeItem(SESSION_KEY);
  }, [currentUserId]);

  const update = (mutator) =>
    setDb((prev) => {
      const next = JSON.parse(JSON.stringify(prev));
      mutator(next);
      return next;
    });

  const resetDemo = () => {
    localStorage.removeItem(DB_KEY);
    setDb(seedDb());
    setCurrentUserId('u-ayotunde');
  };

  return { db, update, currentUserId, setCurrentUserId, resetDemo };
}

export function notify(db, userId, text, ticketId = null) {
  if (!userId) return;
  db.notifications.unshift({
    id: uid('n'),
    userId,
    text,
    ticketId,
    read: false,
    createdAt: new Date().toISOString(),
  });
}

export const STATUS_LABELS = {
  live: 'Live',
  'in-discussion': 'In discussion',
  'price-agreed': 'Price agreed',
  'escrow-funded': 'Escrow funded',
  'in-progress': 'In progress',
  delivered: 'Delivered, awaiting confirmation',
  completed: 'Completed',
  disputed: 'Disputed',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
  'partially-settled': 'Partially settled',
};

// Demo data layer. Persists the whole database in localStorage so flows
// survive reloads. Production replaces this with Supabase tables plus
// row level security, keeping the same entity shapes (see docs/MVP_SCOPE.md).

import { useEffect, useState } from 'react';
import { seedDb } from './seed.js';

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
        ['users', 'tickets', 'interests', 'notifications'].forEach((key) => {
          db[key] = db[key] || [];
          fresh[key].forEach((item) => {
            if (!db[key].some((x) => x.id === item.id)) db[key].push(item);
          });
        });
        db.seedVersion = fresh.seedVersion;
      }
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

// Payments interface for MIDUMAN.
//
// DEMO MODE: every function below is a mock. No real money moves and no
// payment partner is connected yet.
//
// Production plan: implement this same interface against a licensed partner
// (Paystack or Flutterwave). The partner collects the creator payment and
// makes the executor payout. MIDUMAN only decides release, refund or split.
// Expected production mapping:
//   fundEscrow(ticket, breakdown)  -> partner checkout / dedicated account,
//                                     webhook confirms funding
//   releaseEscrow(escrow)          -> partner transfer to executor bank
//   refundEscrow(escrow, amount)   -> partner refund to original method
//   splitEscrow(escrow, shares)    -> partial transfer + partial refund
//   verifyBankAccount(bank, acct)  -> partner account name resolution
// Keys must live on a server (e.g. Supabase Edge Functions), never in the
// browser bundle.

export const CREATOR_FEE_RATE = 0.075;
export const EXECUTOR_FEE_RATE = 0.075;
export const FEE_RATE_LABEL = '7.5 percent';
export const FEE_TOTAL_LABEL = '15 percent in total';
export const FEE_TAGLINE = 'Just 7 and a half percent from each side. 15 percent in total, shown before you pay, no hidden charges.';
export const FEE_COVERS = 'The fee covers escrow protection, media evidence records, dispute handling and verification checks.';

export function feeBreakdown(agreedPrice) {
  const price = Math.max(0, Math.round(Number(agreedPrice) || 0));
  const creatorFee = Math.round(price * CREATOR_FEE_RATE);
  const executorFee = Math.round(price * EXECUTOR_FEE_RATE);
  return {
    agreedPrice: price,
    creatorFee,
    executorFee,
    creatorPays: price + creatorFee,
    executorReceives: price - executorFee,
    midumanKeeps: creatorFee + executorFee,
  };
}

function mockReference(prefix) {
  return `${prefix}-DEMO-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export const payments = {
  mode: 'demo',

  async fundEscrow(ticket, breakdown) {
    await delay(700);
    return {
      id: mockReference('ESC'),
      ticketId: ticket.id,
      ...breakdown,
      status: 'funded',
      partner: 'Demo escrow, no real payment',
      fundedAt: new Date().toISOString(),
    };
  },

  async releaseEscrow(escrow) {
    await delay(500);
    return {
      id: mockReference('PAY'),
      escrowId: escrow.id,
      ticketId: escrow.ticketId,
      amount: escrow.executorReceives,
      status: 'paid',
      partner: 'Demo payout, no real transfer',
      paidAt: new Date().toISOString(),
    };
  },

  async refundEscrow(escrow, amount) {
    await delay(500);
    return {
      id: mockReference('REF'),
      escrowId: escrow.id,
      ticketId: escrow.ticketId,
      amount: amount ?? escrow.creatorPays,
      status: 'refunded',
      partner: 'Demo refund, no real transfer',
      paidAt: new Date().toISOString(),
    };
  },

  async verifyBankAccount(bankName, accountNumber, accountName) {
    await delay(400);
    const valid = /^\d{10}$/.test(String(accountNumber || '').trim());
    return {
      valid,
      resolvedName: valid ? accountName : null,
      bankName,
      message: valid
        ? 'Demo check passed. In production the payment partner resolves the account name.'
        : 'Enter a 10 digit account number.',
    };
  },
};

export const naira = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

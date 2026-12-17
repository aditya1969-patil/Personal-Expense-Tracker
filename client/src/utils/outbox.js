// Offline outbox: income/expense entries added without network are queued in
// localStorage and synced in order when connectivity returns. Each entry has
// a clientId; the server dedupes on (userId, clientId), so a retry after a
// lost response can never double-create a transaction.
//
// Storage is injectable so the queue logic is unit-testable without a DOM.

export const OUTBOX_KEY = "spendora_outbox";

const defaultStorage = () =>
  typeof localStorage !== "undefined" ? localStorage : null;

export const newClientId = () =>
  typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `cid-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;

const listeners = new Set();
export const subscribeOutbox = (fn) => {
  listeners.add(fn);
  return () => listeners.delete(fn);
};
const notify = (queue) => listeners.forEach((fn) => fn(queue));

export const readQueue = (storage = defaultStorage()) => {
  if (!storage) return [];
  try {
    const parsed = JSON.parse(storage.getItem(OUTBOX_KEY) || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
};

const writeQueue = (queue, storage = defaultStorage()) => {
  if (storage) storage.setItem(OUTBOX_KEY, JSON.stringify(queue));
  notify(queue);
  return queue;
};

// entry: { type: "income" | "expense", payload, clientId?, createdAt? }
export const enqueue = (entry, storage = defaultStorage()) => {
  const queue = readQueue(storage);
  const item = {
    type: entry.type,
    payload: entry.payload,
    clientId: entry.clientId || newClientId(),
    createdAt: entry.createdAt || new Date().toISOString(),
  };
  // Same clientId already queued (double tap / retry): keep one copy.
  if (!queue.some((q) => q.clientId === item.clientId)) queue.push(item);
  writeQueue(queue, storage);
  return item;
};

export const pendingCount = (storage = defaultStorage()) =>
  readQueue(storage).length;

// Pending entries shaped like server records, for optimistic UI.
export const pendingTransactions = (storage = defaultStorage()) =>
  readQueue(storage).map((item) => ({
    ...item.payload,
    _id: item.clientId,
    clientId: item.clientId,
    type: item.type,
    pending: true,
  }));

let flushing = false;

// Flush in order. send(item) must resolve to { success, status }.
// Stops (keeping the rest queued) on 401 (login needed) or any failure,
// so order is preserved and nothing is lost.
export const flushOutbox = async (send, storage = defaultStorage()) => {
  if (flushing) return { sent: 0, remaining: pendingCount(storage), busy: true };
  flushing = true;
  let sent = 0;
  try {
    let queue = readQueue(storage);
    while (queue.length > 0) {
      const item = queue[0];
      let result;
      try {
        result = await send(item);
      } catch {
        break; // network still down: keep everything queued
      }
      if (!result || !result.success) break; // 401/4xx/5xx: keep + retry later
      queue = queue.slice(1);
      writeQueue(queue, storage);
      sent += 1;
    }
    return { sent, remaining: queue.length };
  } finally {
    flushing = false;
  }
};

import { test } from "node:test";
import assert from "node:assert/strict";
import {
  enqueue,
  readQueue,
  flushOutbox,
  pendingTransactions,
} from "../src/utils/outbox.js";

const memoryStorage = () => {
  const map = new Map();
  return {
    getItem: (k) => (map.has(k) ? map.get(k) : null),
    setItem: (k, v) => map.set(k, String(v)),
  };
};

test("enqueue queues in order and dedupes same clientId", () => {
  const s = memoryStorage();
  enqueue({ type: "expense", payload: { amount: 10 }, clientId: "a" }, s);
  enqueue({ type: "income", payload: { amount: 20 }, clientId: "b" }, s);
  enqueue({ type: "expense", payload: { amount: 10 }, clientId: "a" }, s);
  const q = readQueue(s);
  assert.equal(q.length, 2);
  assert.deepEqual(q.map((i) => i.clientId), ["a", "b"]);
  const pending = pendingTransactions(s);
  assert.equal(pending[0].pending, true);
  assert.equal(pending[0].amount, 10);
});

test("flush sends in order and clears on success", async () => {
  const s = memoryStorage();
  enqueue({ type: "expense", payload: { amount: 1 }, clientId: "a" }, s);
  enqueue({ type: "expense", payload: { amount: 2 }, clientId: "b" }, s);
  const sentOrder = [];
  const result = await flushOutbox(async (item) => {
    sentOrder.push(item.clientId);
    return { success: true };
  }, s);
  assert.deepEqual(sentOrder, ["a", "b"]);
  assert.equal(result.sent, 2);
  assert.equal(readQueue(s).length, 0);
});

test("flush keeps queue on failure and stops (401 / network)", async () => {
  const s = memoryStorage();
  enqueue({ type: "expense", payload: { amount: 1 }, clientId: "a" }, s);
  enqueue({ type: "expense", payload: { amount: 2 }, clientId: "b" }, s);

  const unauthorized = await flushOutbox(
    async () => ({ success: false, status: 401 }),
    s
  );
  assert.equal(unauthorized.sent, 0);
  assert.equal(readQueue(s).length, 2);

  let calls = 0;
  const partial = await flushOutbox(async () => {
    calls += 1;
    if (calls === 1) return { success: true };
    throw new Error("offline again");
  }, s);
  assert.equal(partial.sent, 1);
  assert.deepEqual(readQueue(s).map((i) => i.clientId), ["b"]);
});

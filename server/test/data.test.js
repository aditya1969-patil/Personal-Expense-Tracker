import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";

process.env.JWT_SECRET = "test-secret-for-data-tests";
process.env.EMAIL_DISABLED = "1";
process.env.NODE_ENV = "test";

const { default: User } = await import("../models/Users.js");
const { default: Goal } = await import("../models/Goal.js");
const { default: Income } = await import("../models/Income.js");
const { default: Expense } = await import("../models/Expense.js");
const { summarizeMonthly, summarizeYearly, istYearMonth } =
  await import("../utils/summary.js");
const { round2, parsePositiveAmount } = await import("../utils/money.js");

// ---- In-memory stores (no real Mongo) ----
const oid = () => new mongoose.Types.ObjectId().toString();
const userA = { _id: oid(), id: null, name: "A", email: "a@example.com" };
const userB = { _id: oid(), id: null, name: "B", email: "b@example.com" };
userA.id = userA._id;
userB.id = userB._id;
const users = [userA, userB];
User.findById = (id) => ({
  select: async () => users.find((u) => String(u._id) === String(id)) || null,
});

const matches = (doc, query) =>
  Object.entries(query).every(([k, v]) => String(doc[k]) === String(v));

const makeStore = (Model) => {
  const store = [];
  Model.prototype.save = async function () {
    if (!this._id) this._id = new mongoose.Types.ObjectId();
    if (!store.includes(this)) store.push(this);
    return this;
  };
  Model.create = async (data) => {
    const doc = new Model(data);
    if (!doc._id) doc._id = new mongoose.Types.ObjectId();
    store.push(doc);
    return doc;
  };
  Model.findOne = async (query) => store.find((d) => matches(d, query)) || null;
  Model.findOneAndDelete = async (query) => {
    const index = store.findIndex((d) => matches(d, query));
    return index === -1 ? null : store.splice(index, 1)[0];
  };
  Model.findOneAndUpdate = async (query, update, options) => {
    Model.lastUpdateOptions = options;
    const doc = store.find((d) => matches(d, query));
    if (!doc) return null;
    Object.assign(doc, update);
    return doc;
  };
  Model.find = (query) => ({
    sort: async () => store.filter((d) => matches(d, query)),
    select: () => ({
      lean: async () => store.filter((d) => matches(d, query)),
    }),
  });
  return store;
};

const goalStore = makeStore(Goal);
const incomeStore = makeStore(Income);
const expenseStore = makeStore(Expense);

const { default: app } = await import("../app.js");
let server, base;
before(async () => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const tokenFor = (user) =>
  jwt.sign({ userId: user._id }, process.env.JWT_SECRET, { expiresIn: "1h" });

const call = async (method, path, user, body) => {
  const res = await fetch(`${base}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${tokenFor(user)}`,
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
};

const futureDate = () => {
  const d = new Date();
  d.setDate(d.getDate() + 30);
  return d.toISOString().slice(0, 10);
};

let goalA;
test("goal create validates title, target and deadline with clean 400s", async () => {
  const ok = await call("POST", "/api/goals/add", userA, {
    title: "Bike",
    description: "For office",
    targetAmount: 50000.555,
    deadline: futureDate(),
  });
  assert.equal(ok.status, 201);
  goalA = ok.data.goal;
  assert.equal(goalA.targetAmount, 50000.56); // rounded to paise

  for (const body of [
    { title: "", targetAmount: 100, deadline: futureDate() },
    { title: "X", targetAmount: 0, deadline: futureDate() },
    { title: "X", targetAmount: -5, deadline: futureDate() },
    { title: "X", targetAmount: "abc", deadline: futureDate() },
    { title: "X", targetAmount: 100, deadline: "2020-01-01" },
    { title: "X", targetAmount: 100 },
  ]) {
    const r = await call("POST", "/api/goals/add", userA, body);
    assert.equal(r.status, 400, JSON.stringify(body));
    assert.equal(r.data.success, false);
  }
});

test("goal IDOR: other user cannot add saving, edit or delete (404)", async () => {
  const saving = await call("POST", "/api/goals/add-saving", userB, {
    goalId: goalA._id,
    amount: 1000,
  });
  assert.equal(saving.status, 404);

  const edit = await call("PUT", `/api/goals/${goalA._id}`, userB, {
    title: "Hacked",
  });
  assert.equal(edit.status, 404);

  const del = await call("DELETE", `/api/goals/${goalA._id}`, userB);
  assert.equal(del.status, 404);

  const stored = goalStore.find((g) => String(g._id) === String(goalA._id));
  assert.equal(stored.title, "Bike");
  assert.equal(stored.currentSaving, 0);
});

test("add saving rejects negative/zero/NaN and rounds; owner edit+delete work", async () => {
  for (const amount of [-100, 0, "abc", undefined]) {
    const r = await call("POST", "/api/goals/add-saving", userA, {
      goalId: goalA._id,
      amount,
    });
    assert.equal(r.status, 400, `amount=${amount}`);
  }
  const badId = await call("POST", "/api/goals/add-saving", userA, {
    goalId: "not-an-id",
    amount: 10,
  });
  assert.equal(badId.status, 400);

  const ok = await call("POST", "/api/goals/add-saving", userA, {
    goalId: goalA._id,
    amount: 100.005,
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.goal.currentSaving, 100.01);

  const edit = await call("PUT", `/api/goals/${goalA._id}`, userA, {
    title: "New Bike",
    targetAmount: 60000,
  });
  assert.equal(edit.status, 200);
  assert.equal(edit.data.goal.title, "New Bike");
  assert.equal(Goal.lastUpdateOptions.runValidators, true);

  const del = await call("DELETE", `/api/goals/${goalA._id}`, userA);
  assert.equal(del.status, 200);
  const again = await call("DELETE", `/api/goals/${goalA._id}`, userA);
  assert.equal(again.status, 404);
});

test("monthly summary separates years and uses IST month boundary", async () => {
  // 2026-01-31T20:00Z = 2026-02-01 01:30 IST -> February 2026.
  assert.deepEqual(istYearMonth("2026-01-31T20:00:00Z"), { year: 2026, month: 2 });

  incomeStore.push(
    { userId: userA.id, amount: 1000, transactionDate: new Date("2025-01-15T10:00:00Z") },
    { userId: userA.id, amount: 2000, transactionDate: new Date("2026-01-15T10:00:00Z") },
    { userId: userA.id, amount: 500.25, transactionDate: new Date("2026-01-31T20:00:00Z") },
    { userId: userB.id, amount: 9999, transactionDate: new Date("2026-01-15T10:00:00Z") }
  );
  expenseStore.push(
    { userId: userA.id, amount: 300.1, transactionDate: new Date("2026-01-10T10:00:00Z") },
    { userId: userA.id, amount: 0.2, transactionDate: new Date("2026-01-11T10:00:00Z") }
  );

  const r2026 = await call("GET", "/api/summary/monthly?year=2026", userA);
  assert.equal(r2026.status, 200);
  const jan26 = r2026.data.find((m) => m._id === 1);
  const feb26 = r2026.data.find((m) => m._id === 2);
  assert.equal(jan26.totalIncome, 2000); // Jan 2025 not merged in
  assert.equal(jan26.totalExpense, 300.3); // 300.1 + 0.2 rounded
  assert.equal(feb26.totalIncome, 500.25); // IST boundary entry
  assert.equal(jan26.year, 2026);

  const r2025 = await call("GET", "/api/summary/monthly?year=2025", userA);
  assert.equal(r2025.data.find((m) => m._id === 1).totalIncome, 1000);

  const yearly = await call("GET", "/api/summary/yearly", userA);
  assert.deepEqual(
    yearly.data.map((y) => [y._id, y.totalIncome]),
    [
      [2025, 1000],
      [2026, 2500.25],
    ]
  );

  // Pure-function check mirrors the endpoint.
  const pure = summarizeMonthly(
    [{ amount: 10, transactionDate: "2026-12-31T19:00:00Z" }],
    [],
    2027
  );
  assert.equal(pure[0].totalIncome, 10); // Jan 2027 IST
  assert.equal(summarizeYearly([], []).length, 0);
});

test("update expense/income: NaN, bad enum and bad ObjectId are 400, not 500", async () => {
  const created = await call("POST", "/api/expenses", userA, {
    amount: 250.555,
    description: "Lunch",
    category: "Food",
    transactionDate: "2026-01-05",
  });
  assert.equal(created.status, 201);
  assert.equal(created.data.data.amount, 250.56);
  const expenseId = created.data.data._id;

  for (const body of [
    { amount: "abc" },
    { amount: -1 },
    { amount: 0 },
    { category: "NotACategory" },
    { category: "Other" }, // custom category missing
    { transactionDate: "not-a-date" },
  ]) {
    const r = await call("PUT", `/api/expenses/${expenseId}`, userA, body);
    assert.equal(r.status, 400, JSON.stringify(body));
  }

  const badId = await call("PUT", "/api/expenses/not-an-id", userA, { amount: 10 });
  assert.equal(badId.status, 400);

  const otherUser = await call("PUT", `/api/expenses/${expenseId}`, userB, {
    amount: 10,
  });
  assert.equal(otherUser.status, 404);

  const ok = await call("PUT", `/api/expenses/${expenseId}`, userA, {
    category: "Other",
    customCategory: "Pets",
    amount: 300,
  });
  assert.equal(ok.status, 200);
  assert.equal(ok.data.data.customCategory, "Pets");
  assert.equal(Expense.lastUpdateOptions.runValidators, true);

  const income = await call("POST", "/api/income", userA, {
    amount: 5000,
    category: "Salary",
    transactionDate: "2026-01-01",
  });
  assert.equal(income.status, 201);
  const incomeId = income.data.data._id;
  const badIncome = await call("PUT", `/api/income/${incomeId}`, userA, {
    category: "Food",
  });
  assert.equal(badIncome.status, 400);
  const badIncomeId = await call("PUT", "/api/income/nope", userA, { amount: 5 });
  assert.equal(badIncomeId.status, 400);
});

test("add expense/income reject NaN amount and round to paise", async () => {
  const nan = await call("POST", "/api/expenses", userA, {
    amount: "abc",
    category: "Food",
    transactionDate: "2026-01-05",
  });
  assert.equal(nan.status, 400);

  const other = await call("POST", "/api/expenses", userA, {
    amount: 10,
    category: "Other",
    transactionDate: "2026-01-05",
  });
  assert.equal(other.status, 400);

  assert.equal(round2(0.1 + 0.2), 0.3);
  assert.equal(parsePositiveAmount("12.345"), 12.35);
  assert.equal(parsePositiveAmount(0), null);
  assert.equal(parsePositiveAmount(""), null);
});

test("offline sync clientId dedupe: same clientId twice = one record", async () => {
  const body = {
    amount: 499,
    description: "Offline groceries",
    category: "Food",
    transactionDate: "2026-01-06",
    clientId: "test-client-id-1",
  };
  const first = await call("POST", "/api/expenses", userA, body);
  assert.equal(first.status, 201);
  assert.equal(first.data.data.clientId, "test-client-id-1");

  // Retry after a lost response: returns the existing record, no duplicate.
  const retry = await call("POST", "/api/expenses", userA, body);
  assert.equal(retry.status, 200);
  assert.equal(retry.data.deduped, true);
  assert.equal(String(retry.data.data._id), String(first.data.data._id));
  assert.equal(
    expenseStore.filter((e) => e.clientId === "test-client-id-1").length,
    1
  );

  // Another user may reuse the same clientId (index is per-user).
  const otherUser = await call("POST", "/api/expenses", userB, body);
  assert.equal(otherUser.status, 201);
  assert.notEqual(String(otherUser.data.data._id), String(first.data.data._id));

  // Income dedupes the same way.
  const incomeBody = {
    amount: 1000,
    category: "Salary",
    transactionDate: "2026-01-06",
    clientId: "test-client-id-2",
  };
  const inc1 = await call("POST", "/api/income", userA, incomeBody);
  const inc2 = await call("POST", "/api/income", userA, incomeBody);
  assert.equal(inc1.status, 201);
  assert.equal(inc2.status, 200);
  assert.equal(inc2.data.deduped, true);
  assert.equal(
    incomeStore.filter((i) => i.clientId === "test-client-id-2").length,
    1
  );
});

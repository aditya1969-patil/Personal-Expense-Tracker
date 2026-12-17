import { test, before, after } from "node:test";
import assert from "node:assert/strict";

process.env.JWT_SECRET = "test-secret";
process.env.EMAIL_DISABLED = "1";
process.env.FRONTEND_URL = "http://localhost:5173";
process.env.NODE_ENV = "test";

const { default: User } = await import("../models/Users.js");
const { hashToken } = await import("../utils/tokens.js");
const { createRateLimiter } = await import("../middleware/rateLimit.js");

// In-memory user store: patch model statics + save, no real Mongo needed.
const store = [];
User.findOne = async (query) =>
  store.find((u) => Object.entries(query).every(([k, v]) => u[k] === v)) || null;
User.findById = (id) => ({
  select: async () => store.find((u) => String(u._id) === String(id)) || null,
});
User.prototype.save = async function () {
  if (!this._id) this._id = `id-${store.length + 1}`;
  // Simulate the pre-save bcrypt hook without hashing cost in tests.
  if (this.isModified?.("password") && !String(this.password).startsWith("hashed:"))
    this.password = `hashed:${this.password}`;
  if (!store.includes(this)) store.push(this);
  return this;
};
User.prototype.comparePassword = async function (candidate) {
  return this.password === `hashed:${candidate}` || this.password === candidate;
};

const { default: app } = await import("../app.js");
let server, base;
before(async () => {
  server = app.listen(0);
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = async (path, body) => {
  const res = await fetch(`${base}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  return { status: res.status, data: await res.json().catch(() => ({})) };
};

test("register creates unverified user, token hashed, password not in token", async () => {
  const r = await post("/api/auth/register", {
    name: "Test", email: "User@Example.com ", password: "Secret123", phone: "9999999999",
  });
  assert.equal(r.status, 200);
  const user = store.find((u) => u.email === "user@example.com");
  assert.ok(user, "email normalized to lowercase");
  assert.equal(user.isVerified, false);
  assert.match(user.verificationToken, /^[a-f0-9]{64}$/); // sha256 hash only
  assert.ok(!user.verificationToken.includes("Secret123"));
  assert.ok(user.verificationTokenExpires > Date.now());
});

test("unverified login blocked with EMAIL_NOT_VERIFIED code", async () => {
  const r = await post("/api/auth/login", { email: "user@example.com", password: "Secret123" });
  assert.equal(r.status, 403);
  assert.equal(r.data.code, "EMAIL_NOT_VERIFIED");
});

test("verify via raw token redirects success and clears token; reuse fails", async () => {
  const user = store.find((u) => u.email === "user@example.com");
  // Recover a raw token the way the email link would carry it.
  const raw = user.generateVerificationToken();
  await user.save();
  assert.equal(user.verificationToken, hashToken(raw));
  const res = await fetch(`${base}/api/auth/verify/${raw}`, { redirect: "manual" });
  assert.equal(res.status, 302);
  assert.match(res.headers.get("location"), /verification-success\?status=success/);
  assert.equal(user.isVerified, true);
  assert.equal(user.verificationToken, undefined);
  const again = await fetch(`${base}/api/auth/verify/${raw}`, { redirect: "manual" });
  assert.match(again.headers.get("location"), /status=failed/);
});

test("expired verification token fails", async () => {
  await post("/api/auth/register", { name: "Exp", email: "exp@example.com", password: "Secret123" });
  const user = store.find((u) => u.email === "exp@example.com");
  const raw = user.generateVerificationToken();
  user.verificationTokenExpires = Date.now() - 1000;
  const res = await fetch(`${base}/api/auth/verify/${raw}`, { redirect: "manual" });
  assert.match(res.headers.get("location"), /status=failed/);
  assert.equal(user.isVerified, false);
});

test("duplicate verified email returns 409, not 500", async () => {
  const r = await post("/api/auth/register", {
    name: "Dup", email: "USER@example.com", password: "Secret123",
  });
  assert.equal(r.status, 409);
});

test("resend + forgot are generic for unknown emails (no enumeration)", async () => {
  const a = await post("/api/auth/resend-verification", { email: "nobody@example.com" });
  const b = await post("/api/auth/forgot-password", { email: "nobody@example.com" });
  assert.equal(a.status, 200); assert.equal(b.status, 200);
  assert.match(a.data.message, /If this email/);
  assert.match(b.data.message, /If this email/);
});

test("reset token is single-use and old login JWT is invalidated", async () => {
  const login = await post("/api/auth/login", { email: "user@example.com", password: "Secret123" });
  assert.equal(login.status, 200);
  const oldToken = login.data.token;
  await new Promise((r) => setTimeout(r, 1100)); // ensure iat < passwordChangedAt
  await post("/api/auth/forgot-password", { email: "user@example.com" });
  const user = store.find((u) => u.email === "user@example.com");
  const raw = user.generatePasswordResetToken();
  const ok = await post(`/api/auth/reset-password/${raw}`, { password: "NewSecret456" });
  assert.equal(ok.status, 200);
  const reuse = await post(`/api/auth/reset-password/${raw}`, { password: "NewSecret456" });
  assert.equal(reuse.status, 400);
  const me = await fetch(`${base}/api/auth/me`, { headers: { Authorization: `Bearer ${oldToken}` } });
  assert.equal(me.status, 401);
  const relogin = await post("/api/auth/login", { email: "user@example.com", password: "NewSecret456" });
  assert.equal(relogin.status, 200);
});

test("rate limiter returns 429 after max attempts", async () => {
  const limiter = createRateLimiter({ windowMs: 60000, max: 2, message: "slow down" });
  const run = () => new Promise((resolve) => {
    const res = { set() {}, status(c) { this.code = c; return this; }, json(b) { resolve({ code: this.code, body: b }); } };
    limiter({ ip: "1.2.3.4", baseUrl: "/api/auth", path: "/login" }, res, () => resolve({ code: 200 }));
  });
  assert.equal((await run()).code, 200);
  assert.equal((await run()).code, 200);
  const third = await run();
  assert.equal(third.code, 429);
  assert.equal(third.body.message, "slow down");
});

// ---- Continue with Google (PR3) ----
// Token verification is mocked: the fake verifier maps credential strings to
// payloads and throws for anything else (bad signature / wrong audience).
const { setGoogleVerifierForTests } = await import("../utils/googleAuth.js");
const googlePayloads = {
  "cred-new": { sub: "g-100", email: "New@Gmail.com", email_verified: true, name: "New User", picture: "https://example.com/a.png" },
  "cred-existing-email": { sub: "g-200", email: "user@example.com", email_verified: true, name: "Test" },
  "cred-unverified": { sub: "g-300", email: "unv@gmail.com", email_verified: false, name: "Unv" },
};
setGoogleVerifierForTests(async (credential) => {
  const payload = googlePayloads[credential];
  if (!payload) throw new Error("invalid token / wrong audience");
  return payload;
});

test("google endpoint returns clean 503 when GOOGLE_CLIENT_ID is unset", async () => {
  delete process.env.GOOGLE_CLIENT_ID;
  const r = await post("/api/auth/google", { credential: "cred-new" });
  assert.equal(r.status, 503);
  assert.match(r.data.message, /not configured/);
  process.env.GOOGLE_CLIENT_ID = "test-client-id.apps.googleusercontent.com";
});

test("google sign-in creates a new verified user with no password", async () => {
  const r = await post("/api/auth/google", { credential: "cred-new" });
  assert.equal(r.status, 200);
  assert.ok(r.data.token);
  const user = store.find((u) => u.email === "new@gmail.com");
  assert.ok(user, "email normalized");
  assert.equal(user.googleId, "g-100");
  assert.equal(user.isVerified, true);
  assert.equal(user.password, undefined);
  assert.equal(user.avatar, "https://example.com/a.png");
});

test("google sign-in again matches by googleId (no duplicate user)", async () => {
  const before = store.filter((u) => u.email === "new@gmail.com").length;
  const r = await post("/api/auth/google", { credential: "cred-new" });
  assert.equal(r.status, 200);
  assert.equal(store.filter((u) => u.email === "new@gmail.com").length, before);
});

test("google sign-in links googleId to existing email account", async () => {
  const r = await post("/api/auth/google", { credential: "cred-existing-email" });
  assert.equal(r.status, 200);
  const user = store.find((u) => u.email === "user@example.com");
  assert.equal(user.googleId, "g-200");
  assert.equal(user.isVerified, true);
  assert.ok(user.password, "existing password kept");
});

test("google sign-in rejects unverified Google email", async () => {
  const r = await post("/api/auth/google", { credential: "cred-unverified" });
  assert.equal(r.status, 401);
  assert.match(r.data.message, /not verified/);
  assert.equal(store.find((u) => u.email === "unv@gmail.com"), undefined);
});

test("google sign-in rejects invalid token / wrong audience", async () => {
  const r = await post("/api/auth/google", { credential: "cred-forged" });
  assert.equal(r.status, 401);
  const missing = await post("/api/auth/google", {});
  assert.equal(missing.status, 400);
});

test("google-only account gets a clear message on password login", async () => {
  const r = await post("/api/auth/login", { email: "new@gmail.com", password: "Whatever123" });
  assert.equal(r.status, 401);
  assert.equal(r.data.code, "GOOGLE_ONLY_ACCOUNT");
  assert.match(r.data.message, /Continue with Google/);
});

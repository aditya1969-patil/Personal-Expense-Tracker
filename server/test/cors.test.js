import { test, before, after } from "node:test";
import assert from "node:assert/strict";

// Production CORS: only FRONTEND_URL origins allowed, localhost blocked.
process.env.NODE_ENV = "production";
process.env.FRONTEND_URL = "https://spendora.vercel.app, https://www.example.com/";
process.env.JWT_SECRET = "test-secret";

const { default: app } = await import("../app.js");
let server, base;
before(async () => {
  server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const preflight = (origin) =>
  fetch(`${base}/api/health`, {
    method: "OPTIONS",
    headers: { Origin: origin, "Access-Control-Request-Method": "GET" },
  });

test("allowed FRONTEND_URL origin passes CORS preflight", async () => {
  const res = await preflight("https://spendora.vercel.app");
  assert.equal(res.headers.get("access-control-allow-origin"), "https://spendora.vercel.app");
});

test("second comma-separated origin (trailing slash in env) passes", async () => {
  const res = await preflight("https://www.example.com");
  assert.equal(res.headers.get("access-control-allow-origin"), "https://www.example.com");
});

test("unknown origin and localhost are blocked in production", async () => {
  for (const origin of ["https://evil.example.com", "http://localhost:5173"]) {
    const res = await preflight(origin);
    assert.notEqual(res.headers.get("access-control-allow-origin"), origin);
  }
});

test("health endpoint returns simple ok, no IP leak", async () => {
  const res = await fetch(`${base}/api/health`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { status: "ok" });
});

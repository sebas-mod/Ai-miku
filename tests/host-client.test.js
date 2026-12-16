import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { after, test } from "node:test";
import {
  MikuHostApiError,
  enrollHostBot,
  getHostApiBaseUrl,
  loadHostCredential,
  requestHostApi,
  saveHostCredential,
} from "../src/lib/host/client.js";

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "ai-miku-host-tests-"));
after(() => fs.rmSync(tempRoot, { recursive: true, force: true }));
const credentialToken = `mhu_${"A".repeat(43)}`;

test("API base URL requires HTTPS and rejects embedded credentials or paths", () => {
  assert.equal(getHostApiBaseUrl("https://api.example.com"), "https://api.example.com");
  assert.throws(() => getHostApiBaseUrl("http://api.example.com"), MikuHostApiError);
  assert.throws(() => getHostApiBaseUrl("https://user:pass@api.example.com"), MikuHostApiError);
  assert.throws(() => getHostApiBaseUrl("https://api.example.com/private"), MikuHostApiError);
});

test("credential file is saved with mode 600 and unsafe permissions are rejected", () => {
  const filePath = path.join(tempRoot, "storage", "host", "credentials.json");
  saveHostCredential({ baseUrl: "https://api.example.com", credentialToken, credentialId: "test-id", expiresAt: "2027-12-16T00:00:00.000Z" }, filePath);
  assert.equal(fs.statSync(filePath).mode & 0o777, 0o600);
  assert.deepEqual(loadHostCredential(filePath), { baseUrl: "https://api.example.com", credentialToken });
  fs.chmodSync(filePath, 0o644);
  assert.throws(() => loadHostCredential(filePath), /permisos 600/);
});

test("authenticated API calls send Bearer and idempotency headers without following redirects", async () => {
  let call;
  const result = await requestHostApi("/host-bot/credits/grant", {
    method: "POST",
    body: { username: "luna", amount: 25 },
    token: credentialToken,
    idempotencyKey: "wa-message-key-0000001",
    baseUrl: "https://api.example.com",
    fetcher: async (url, options) => {
      call = { url: String(url), options };
      return new Response(JSON.stringify({ transactionId: "txn-1" }), { status: 200 });
    },
  });
  assert.deepEqual(result, { transactionId: "txn-1" });
  assert.equal(call.url, "https://api.example.com/host-bot/credits/grant");
  assert.equal(call.options.headers.Authorization, `Bearer ${credentialToken}`);
  assert.equal(call.options.headers["Idempotency-Key"], "wa-message-key-0000001");
  assert.equal(call.options.redirect, "error");
  assert.deepEqual(JSON.parse(call.options.body), { username: "luna", amount: 25 });
});

test("enrollment sends the one-use code only in the HTTPS request body", async () => {
  const enrollmentToken = `enr_${"B".repeat(43)}`;
  let call;
  const response = await enrollHostBot(enrollmentToken, {
    baseUrl: "https://api.example.com",
    fetcher: async (url, options) => {
      call = { url: String(url), options };
      return new Response(JSON.stringify({ credentialId: "credential-1", credentialToken, expiresAt: "2027-12-16T00:00:00.000Z" }), { status: 201 });
    },
  });
  assert.equal(response.credentialId, "credential-1");
  assert.equal(call.url, "https://api.example.com/host-bot/enroll");
  assert.equal(call.options.headers.Authorization, undefined);
  assert.deepEqual(JSON.parse(call.options.body), { enrollmentToken });
});

test("HTTP and malformed-response errors are sanitized and null JSON does not crash", async () => {
  await assert.rejects(
    requestHostApi("/host-bot/users", {
      method: "POST", body: { username: "bad" }, baseUrl: "https://api.example.com",
      fetcher: async () => new Response(JSON.stringify({ error: "Código inválido", code: "INVALID_ENROLLMENT_TOKEN" }), { status: 401 }),
    }),
    (error) => error instanceof MikuHostApiError && error.status === 401 && error.code === "INVALID_ENROLLMENT_TOKEN",
  );
  await assert.rejects(
    requestHostApi("/health", { baseUrl: "https://api.example.com", fetcher: async () => new Response("not json", { status: 200 }) }),
    (error) => error instanceof MikuHostApiError && error.code === "HOST_INVALID_RESPONSE",
  );
  assert.deepEqual(await requestHostApi("/health", { baseUrl: "https://api.example.com", fetcher: async () => new Response("null", { status: 200 }) }), {});
});

import assert from "node:assert/strict";
import test, { mock } from "node:test";

import { createInstituteSmsSender, type SmsLogEntry, type SmsSenderDeps } from "./sender";
import type { SmsProvider, SmsSendResult } from "./provider";

/*
 * sendInstituteSms talks to three outside things: the SMS gateway, the database and platform settings.
 * Every one of them is replaced by a mock here, so these tests need no network, no Postgres and no money.
 */

const INSTITUTE = "inst-1";
const GOOD = "01712345678"; // normalises to 8801712345678

function setup(opts: { credit?: number | null; provider?: SmsProvider | null; sendResults?: SmsSendResult[] } = {}) {
  const results = [...(opts.sendResults ?? [])];
  const send = mock.fn(async (_to: string, _body: string, _senderId: string): Promise<SmsSendResult> => results.shift() ?? { ok: true, providerMessageId: "m-1" });
  const provider: SmsProvider | null = opts.provider === undefined ? { label: "FakeGateway", send } : opts.provider;

  const deps = {
    getProvider: mock.fn(() => provider),
    getCreditBalance: mock.fn(async (_instituteId: string) => (opts.credit === undefined ? 100 : opts.credit)),
    getSettings: mock.fn(async () => ({ smsSenderId: "ACADIFY", smsRatePoisha: 35 })),
    logMessage: mock.fn(async (_entry: SmsLogEntry) => {}),
    debitCredit: mock.fn(async (_instituteId: string, _segments: number) => {}),
    normalizeNumber: (raw: string) => {
      const d = raw.replace(/\D/g, "");
      return /^01[3-9]\d{8}$/.test(d) ? `88${d}` : "";
    },
  } satisfies SmsSenderDeps;

  return { send, deps, sendSms: createInstituteSmsSender(deps) };
}

test("nothing is sent when every number is invalid or every body is empty", async () => {
  const { send, deps, sendSms } = setup();
  const result = await sendSms(INSTITUTE, [
    { to: "12345", body: "Hello" },
    { to: GOOD, body: "" },
  ]);
  assert.deepEqual(result, { ok: false, reason: "nothing-to-send" });
  assert.equal(send.mock.callCount(), 0);
  assert.equal(deps.getCreditBalance.mock.callCount(), 0, "does not even look at the balance");
});

test("reports not-connected, and sends nothing, when no gateway is configured", async () => {
  const { send, deps, sendSms } = setup({ provider: null });
  const result = await sendSms(INSTITUTE, [{ to: GOOD, body: "Hello" }]);
  assert.deepEqual(result, { ok: false, reason: "not-connected" });
  assert.equal(send.mock.callCount(), 0);
  assert.equal(deps.logMessage.mock.callCount(), 0);
});

test("refuses to send when the institute cannot afford every part, and says how many it needs", async () => {
  const { send, deps, sendSms } = setup({ credit: 2 });
  const result = await sendSms(INSTITUTE, [
    { to: GOOD, body: "one" },
    { to: GOOD, body: "two" },
    { to: GOOD, body: "three" },
  ]);
  assert.deepEqual(result, { ok: false, reason: "no-credit", needed: 3, balance: 2 });
  assert.equal(send.mock.callCount(), 0);
  assert.equal(deps.logMessage.mock.callCount(), 0);
  assert.equal(deps.debitCredit.mock.callCount(), 0);
});

test("an unknown institute is treated as having no credit", async () => {
  const { sendSms } = setup({ credit: null });
  const result = await sendSms("ghost", [{ to: GOOD, body: "Hello" }]);
  assert.deepEqual(result, { ok: false, reason: "no-credit", needed: 1, balance: 0 });
});

test("Bangla text is billed per Unicode part", async () => {
  const { sendSms } = setup({ credit: 1 });
  const result = await sendSms(INSTITUTE, [{ to: GOOD, body: "আ".repeat(71) }]); // 71 chars > 70 → 2 parts
  assert.deepEqual(result, { ok: false, reason: "no-credit", needed: 2, balance: 1 });
});

test("a successful send uses the normalised number and sender id, logs the cost and debits once", async () => {
  const { send, deps, sendSms } = setup();
  const result = await sendSms(INSTITUTE, [{ to: GOOD, body: "Your child was absent today." }]);

  assert.deepEqual(result, { ok: true, sent: 1, failed: 0, segments: 1 });
  assert.deepEqual(send.mock.calls[0].arguments, ["8801712345678", "Your child was absent today.", "ACADIFY"]);

  const logged = deps.logMessage.mock.calls[0].arguments[0];
  assert.equal(logged.status, "sent");
  assert.equal(logged.provider, "FakeGateway");
  assert.equal(logged.providerMessageId, "m-1");
  assert.equal(logged.costPoisha, 35);
  assert.equal(logged.error, null);

  assert.deepEqual(deps.debitCredit.mock.calls.map((c) => c.arguments), [[INSTITUTE, 1]]);
});

test("a failed message is logged with its error, costs nothing and is not debited", async () => {
  const { deps, sendSms } = setup({
    sendResults: [{ ok: true, providerMessageId: "a" }, { ok: false, error: "gateway timeout" }],
  });
  const result = await sendSms(INSTITUTE, [
    { to: GOOD, body: "first" },
    { to: "01812345678", body: "second" },
  ]);

  assert.deepEqual(result, { ok: true, sent: 1, failed: 1, segments: 1 });
  const [first, second] = deps.logMessage.mock.calls.map((c) => c.arguments[0]);
  assert.equal(first.status, "sent");
  assert.equal(second.status, "failed");
  assert.equal(second.error, "gateway timeout");
  assert.equal(second.costPoisha, 0);
  assert.deepEqual(deps.debitCredit.mock.calls.map((c) => c.arguments), [[INSTITUTE, 1]]);
});

test("when every message fails, no credit is taken", async () => {
  const { deps, sendSms } = setup({ sendResults: [{ ok: false, error: "down" }, { ok: false, error: "down" }] });
  const result = await sendSms(INSTITUTE, [
    { to: GOOD, body: "x" },
    { to: GOOD, body: "y" },
  ]);
  assert.deepEqual(result, { ok: true, sent: 0, failed: 2, segments: 0 });
  assert.equal(deps.debitCredit.mock.callCount(), 0);
});

test("invalid recipients are dropped but valid ones in the same batch still go out", async () => {
  const { send, sendSms } = setup();
  const result = await sendSms(INSTITUTE, [
    { to: "nope", body: "skipped" },
    { to: GOOD, body: "delivered" },
  ]);
  assert.deepEqual(result, { ok: true, sent: 1, failed: 0, segments: 1 });
  assert.equal(send.mock.callCount(), 1);
});

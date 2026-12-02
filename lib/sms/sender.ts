import type { SmsProvider } from "./provider";
import { smsSegments } from "./segments";

/*
 * The SMS sending rules, with every outside dependency passed in (dependency injection).
 * Production wires real ones in send.ts; the tests wire mocks, so they need no gateway, database or network.
 * This file must stay free of "server-only" and database imports for that reason.
 */

export type InstituteSmsResult =
  | { ok: true; sent: number; failed: number; segments: number }
  | { ok: false; reason: "not-connected" | "no-credit" | "nothing-to-send"; needed?: number; balance?: number };

export interface SmsLogEntry {
  instituteId: string;
  to: string;
  body: string;
  segments: number;
  status: "sent" | "failed";
  provider: string;
  providerMessageId: string | null;
  error: string | null;
  costPoisha: number;
}

export interface SmsSenderDeps {
  getProvider(): SmsProvider | null;
  /** Remaining credit in SMS parts, or null when the institute does not exist. */
  getCreditBalance(instituteId: string): Promise<number | null>;
  getSettings(): Promise<{ smsSenderId: string; smsRatePoisha: number }>;
  logMessage(entry: SmsLogEntry): Promise<void>;
  debitCredit(instituteId: string, segments: number): Promise<void>;
  /** International digits (8801…) for a valid Bangladesh mobile, "" otherwise. */
  normalizeNumber(raw: string): string;
}

/**
 * Builds the sender. It checks the gateway and the institute's credit before anything goes out,
 * logs every message, and takes credit only for the parts that were actually delivered.
 */
export function createInstituteSmsSender(deps: SmsSenderDeps) {
  return async function sendInstituteSms(instituteId: string, messages: { to: string; body: string }[]): Promise<InstituteSmsResult> {
    const valid = messages
      .map((m) => ({ ...m, to: deps.normalizeNumber(m.to), segments: smsSegments(m.body).segments }))
      .filter((m) => m.to && m.body);
    if (!valid.length) return { ok: false, reason: "nothing-to-send" };

    const provider = deps.getProvider();
    if (!provider) return { ok: false, reason: "not-connected" };

    const needed = valid.reduce((n, m) => n + m.segments, 0);
    const balance = await deps.getCreditBalance(instituteId);
    if (balance === null || balance < needed) return { ok: false, reason: "no-credit", needed, balance: balance ?? 0 };

    const settings = await deps.getSettings();
    let sent = 0;
    let failed = 0;
    let used = 0;
    for (const m of valid) {
      const result = await provider.send(m.to, m.body, settings.smsSenderId);
      await deps.logMessage({
        instituteId,
        to: m.to,
        body: m.body,
        segments: m.segments,
        status: result.ok ? "sent" : "failed",
        provider: provider.label,
        providerMessageId: result.ok ? (result.providerMessageId ?? null) : null,
        error: result.ok ? null : result.error,
        costPoisha: result.ok ? m.segments * settings.smsRatePoisha : 0,
      });
      if (result.ok) {
        sent++;
        used += m.segments;
      } else failed++;
    }

    if (used) await deps.debitCredit(instituteId, used);
    return { ok: true, sent, failed, segments: used };
  };
}

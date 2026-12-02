import "server-only";

import { eq, sql } from "drizzle-orm";

import { db, institutes, smsMessages } from "@/lib/db";
import { getSettings } from "@/lib/settings/queries";
import { bdMobileDigits } from "@/lib/settings/types";
import { getSmsProvider } from "./provider";
import { createInstituteSmsSender } from "./sender";

export type { InstituteSmsResult } from "./sender";

/**
 * Sends SMS on behalf of an institute: checks the provider and the institute's credit balance first,
 * logs every message, and takes the credits for the ones that went out.
 * The rules live in sender.ts (unit-tested with mocks); this file only wires in the real gateway and database.
 */
export const sendInstituteSms = createInstituteSmsSender({
  getProvider: getSmsProvider,
  normalizeNumber: bdMobileDigits,

  async getCreditBalance(instituteId) {
    const [inst] = await db.select({ credit: institutes.smsCredit }).from(institutes).where(eq(institutes.id, instituteId)).limit(1);
    return inst ? inst.credit : null;
  },

  getSettings,

  async logMessage(entry) {
    await db.insert(smsMessages).values(entry);
  },

  async debitCredit(instituteId, segments) {
    await db
      .update(institutes)
      .set({ smsCredit: sql`${institutes.smsCredit} - ${segments}`, smsUsed: sql`${institutes.smsUsed} + ${segments}` })
      .where(eq(institutes.id, instituteId));
  },
});

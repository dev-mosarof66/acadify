"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";

import { assertInstituteMember } from "@/lib/auth/session";
import { db, sponsorships, students } from "@/lib/db";
import { dhakaDate } from "@/lib/institute/attendance-queries";
import type { SponsorshipKind } from "./queries";

export type FundResult = { ok: true } | { ok: false; error: string };

const KINDS: SponsorshipKind[] = ["lillah", "yateem", "zakat"];
const UUID = /^[0-9a-f-]{36}$/i;
const toAscii = (v: string) => v.replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d)));

/** Records that a fund or donor supports a student. */
export async function addSponsorship(form: FormData): Promise<FundResult> {
  const me = await assertInstituteMember("fees:manage");
  if (!me) return { ok: false, error: "Your role can't manage funds." };
  const get = (k: string, max = 120) => String(form.get(k) ?? "").trim().slice(0, max);
  const studentId = get("studentId");
  const kind = get("kind") as SponsorshipKind;
  const amount = Number(toAscii(get("monthlyAmount")) || 0);
  if (!UUID.test(studentId)) return { ok: false, error: "Choose a student." };
  if (!KINDS.includes(kind)) return { ok: false, error: "Choose the kind of support." };
  if (!Number.isInteger(amount) || amount < 0 || amount > 1_000_000) return { ok: false, error: "Enter the monthly amount in taka, or leave it 0." };

  const [st] = await db
    .select({ id: students.id })
    .from(students)
    .where(and(eq(students.id, studentId), eq(students.instituteId, me.active.instituteId)))
    .limit(1);
  if (!st) return { ok: false, error: "This student is not in your institute." };

  await db.insert(sponsorships).values({ instituteId: me.active.instituteId, studentId, kind, donor: get("donor"), monthlyAmount: amount, note: get("note", 300) });
  revalidatePath("/dashboard/funds");
  return { ok: true };
}

/** Ends a sponsorship (it stays on record with an end date). */
export async function endSponsorship(id: string): Promise<FundResult> {
  const me = await assertInstituteMember("fees:manage");
  if (!me) return { ok: false, error: "Your role can't manage funds." };
  if (!UUID.test(id)) return { ok: false, error: "Unknown record." };
  await db
    .update(sponsorships)
    .set({ endedOn: dhakaDate(Date.now()) })
    .where(and(eq(sponsorships.id, id), eq(sponsorships.instituteId, me.active.instituteId)));
  revalidatePath("/dashboard/funds");
  return { ok: true };
}

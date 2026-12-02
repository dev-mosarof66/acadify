import "server-only";

import { and, asc, desc, eq, isNull } from "drizzle-orm";

import { classes, db, sections, sponsorships, students } from "@/lib/db";

export type SponsorshipKind = "lillah" | "yateem" | "zakat";

export interface SponsorshipRow {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  sectionName: string;
  kind: SponsorshipKind;
  donor: string;
  monthlyAmount: number;
  note: string;
  startedOn: string;
}

/** Students currently supported by a fund, newest first. */
export async function getSponsorships(instituteId: string): Promise<SponsorshipRow[]> {
  return db
    .select({
      id: sponsorships.id,
      studentId: students.id,
      studentName: students.name,
      className: classes.name,
      sectionName: sections.name,
      kind: sponsorships.kind,
      donor: sponsorships.donor,
      monthlyAmount: sponsorships.monthlyAmount,
      note: sponsorships.note,
      startedOn: sponsorships.startedOn,
    })
    .from(sponsorships)
    .innerJoin(students, eq(sponsorships.studentId, students.id))
    .innerJoin(classes, eq(students.classId, classes.id))
    .innerJoin(sections, eq(students.sectionId, sections.id))
    .where(and(eq(sponsorships.instituteId, instituteId), isNull(sponsorships.endedOn)))
    .orderBy(desc(sponsorships.startedOn), asc(students.name));
}

/** Active students, for the picker. */
export async function getStudentOptions(instituteId: string) {
  return db
    .select({ id: students.id, name: students.name, className: classes.name, sectionName: sections.name, roll: students.roll })
    .from(students)
    .innerJoin(classes, eq(students.classId, classes.id))
    .innerJoin(sections, eq(students.sectionId, sections.id))
    .where(and(eq(students.instituteId, instituteId), eq(students.status, "active")))
    .orderBy(asc(classes.sortOrder), asc(sections.name), asc(students.roll));
}

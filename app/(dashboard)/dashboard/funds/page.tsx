import { Suspense } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { SponsorshipForm, SponsorshipList } from "@/components/dashboard/funds";
import { PageHeader } from "@/components/super-admin/ui";
import { can } from "@/lib/auth/rbac";
import { requireInstituteMember } from "@/lib/auth/session";
import { taka } from "@/lib/fees/format";
import { getSponsorships, getStudentOptions } from "@/lib/funds/queries";

export const metadata = { title: "Lillah & Yateem funds" };

async function Funds() {
  const viewer = await requireInstituteMember("fees:read");
  const canEdit = can(viewer.active.role, "fees:manage");
  const [rows, options] = await Promise.all([getSponsorships(viewer.active.instituteId), canEdit ? getStudentOptions(viewer.active.instituteId) : Promise.resolve([])]);
  const monthly = rows.reduce((n, r) => n + r.monthlyAmount, 0);
  return (
    <>
      <PageHeader title="Lillah & Yateem funds" description={rows.length ? `${rows.length} supported students · ${taka(monthly)} a month` : "Students whose costs a fund or donor covers"} />
      {canEdit && <SponsorshipForm options={options.map((s) => ({ id: s.id, label: `${s.name} · ${s.className} ${s.sectionName} · Roll ${s.roll}` }))} />}
      <SponsorshipList rows={rows} canEdit={canEdit} />
    </>
  );
}

export default function FundsPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 rounded-2xl" />}>
      <Funds />
    </Suspense>
  );
}

"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Panel } from "@/components/super-admin/ui";
import { addSponsorship, endSponsorship } from "@/lib/funds/actions";
import type { SponsorshipKind, SponsorshipRow } from "@/lib/funds/queries";
import { cn } from "@/lib/utils";

const KIND_LABELS: Record<SponsorshipKind, string> = { lillah: "Lillah", yateem: "Yateem", zakat: "Zakat" };
const select = "h-10 min-w-0 rounded-xl border border-border bg-card px-3 text-sm";

export function SponsorshipForm({ options }: { options: { id: string; label: string }[] }) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const [error, setError] = React.useState<string>();
  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    start(async () => {
      const r = await addSponsorship(data);
      if (!r.ok) return setError(r.error);
      setError(undefined);
      form.reset();
      router.refresh();
    });
  };
  return (
    <Panel>
      <form onSubmit={onSubmit} className="grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1.5fr_1fr_auto]">
        <select name="studentId" required className={select} defaultValue="">
          <option value="" disabled>
            Student…
          </option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
        <select name="kind" className={select} defaultValue="lillah">
          {Object.entries(KIND_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <Input name="donor" placeholder="Donor or fund (optional)" className="h-10 rounded-xl" />
        <Input name="monthlyAmount" inputMode="numeric" placeholder="Taka / month" className="h-10 rounded-xl" />
        <Button disabled={pending} className="h-10 rounded-xl">
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
          Add
        </Button>
        {error && <p className="text-sm font-semibold text-destructive sm:col-span-2 lg:col-span-5">{error}</p>}
      </form>
    </Panel>
  );
}

export function SponsorshipList({ rows, canEdit }: { rows: SponsorshipRow[]; canEdit: boolean }) {
  const router = useRouter();
  const [pending, start] = React.useTransition();
  const end = (id: string) =>
    start(async () => {
      await endSponsorship(id);
      router.refresh();
    });
  if (!rows.length) {
    return (
      <Panel>
        <p className="px-6 py-12 text-center text-sm text-muted-foreground">No supported students yet.</p>
      </Panel>
    );
  }
  return (
    <Panel>
      <ul className="divide-y divide-border">
        {rows.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">{r.studentName}</p>
              <p className="text-xs text-muted-foreground">
                {r.className} · {r.sectionName} · since {r.startedOn}
                {r.donor && ` · ${r.donor}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className={cn("rounded-full px-2.5 py-1 text-xs font-bold", r.kind === "yateem" ? "bg-warning-light text-accent-foreground" : "bg-primary-light text-primary")}>
                {KIND_LABELS[r.kind]}
              </span>
              <span className="w-24 text-right text-sm font-semibold">{r.monthlyAmount ? `৳${r.monthlyAmount.toLocaleString("en-IN")}/mo` : "-"}</span>
              {canEdit && (
                <button
                  type="button"
                  aria-label="End support"
                  disabled={pending}
                  className="grid size-8 place-items-center rounded-lg border border-border text-muted-foreground hover:text-destructive"
                  onClick={() => end(r.id)}
                >
                  <X className="size-4" />
                </button>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

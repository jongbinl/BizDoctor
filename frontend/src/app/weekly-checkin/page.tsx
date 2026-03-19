"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { apiGet, apiPost } from "@/lib/api";
import { useAuthGuard } from "@/lib/use-auth-guard";
import {
  BusinessProfile,
  DailyTrackingSummary,
  UserProfileResponse,
  WeeklyCheckin,
} from "@/lib/types";

const statusOptions = [
  { value: "on_track", label: "On Track" },
  { value: "at_risk", label: "At Risk" },
  { value: "off_track", label: "Off Track" },
];

const statusMeta: Record<string, { tone: string; accent: string }> = {
  on_track: {
    tone: "Momentum is holding and the week feels operationally steady.",
    accent: "rgba(32, 135, 90, 0.14)",
  },
  at_risk: {
    tone: "Progress happened, but execution still needs tighter follow-through.",
    accent: "rgba(176, 122, 32, 0.16)",
  },
  off_track: {
    tone: "The week needs a reset before this pattern becomes the default.",
    accent: "rgba(154, 44, 44, 0.16)",
  },
};

function getWeekStartDate() {
  const current = new Date();
  const day = current.getDay();
  const diff = current.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(current);
  monday.setDate(diff);
  return monday.toISOString().slice(0, 10);
}

function WeeklyCheckinPageContent() {
  const ready = useAuthGuard();
  const router = useRouter();
  const searchParams = useSearchParams();
  const businessProfileId = searchParams.get("businessProfileId");
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [history, setHistory] = useState<WeeklyCheckin[]>([]);
  const [trackingSummary, setTrackingSummary] = useState<DailyTrackingSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    weekStartDate: getWeekStartDate(),
    revenue: "",
    leads: "",
    sales: "",
    bookedCalls: "",
    biggestWin: "",
    biggestBlocker: "",
    completedActions: "",
    missedActions: "",
    overallStatus: "at_risk",
  });

  useEffect(() => {
    let active = true;

    apiGet<UserProfileResponse>("/users/me/profile")
      .then(async (result) => {
        if (!active) {
          return;
        }

        const currentProfile = result.latestBusinessProfile;
        const targetBusinessId = businessProfileId ?? currentProfile?.id;

        setProfile(currentProfile);

        if (!targetBusinessId) {
          return;
        }

        const items = await apiGet<WeeklyCheckin[]>(
          `/business-profiles/${targetBusinessId}/weekly-checkins`,
        );
        const summary = await apiGet<DailyTrackingSummary>(
          `/business-profiles/${targetBusinessId}/daily-tracking/summary`,
        );

        if (!active) {
          return;
        }

        setHistory(items);
        setTrackingSummary(summary);
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load weekly check-in.");
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [businessProfileId]);

  const targetBusinessId = businessProfileId ?? profile?.id ?? null;
  const kpiSnapshot = useMemo(
    () => [
      {
        label: "Revenue",
        value: form.revenue ? `$${Number(form.revenue).toLocaleString()}` : "$0",
      },
      { label: "Leads", value: form.leads || "0" },
      { label: "Sales", value: form.sales || "0" },
      { label: "Booked calls", value: form.bookedCalls || "0" },
    ],
    [form.bookedCalls, form.leads, form.revenue, form.sales],
  );
  const selectedStatus = statusOptions.find((option) => option.value === form.overallStatus);

  useEffect(() => {
    if (!trackingSummary) {
      return;
    }

    setForm((current) => ({
      ...current,
      revenue: current.revenue || String(Math.round(trackingSummary.last7Days.revenue || 0)),
      leads: current.leads || String(trackingSummary.last7Days.leadCount || 0),
      sales: current.sales || String(trackingSummary.last7Days.salesCount || 0),
      bookedCalls:
        current.bookedCalls || String(trackingSummary.last7Days.bookedCallsCount || 0),
    }));
  }, [trackingSummary]);

  if (!ready) {
    return (
      <main className="page-shell">
        <section className="section-shell">
          <section className="panel panel-roomy-sm">Checking access...</section>
        </section>
      </main>
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!targetBusinessId) {
      setError("Create a business profile before submitting a weekly check-in.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const checkin = await apiPost<WeeklyCheckin>("/weekly-checkins", {
        businessProfileId: targetBusinessId,
        weekStartDate: form.weekStartDate,
        wins: [form.biggestWin, form.completedActions].filter(Boolean).join("\n\n"),
        blockers: [form.biggestBlocker, form.missedActions].filter(Boolean).join("\n\n"),
        metricsJson: {
          revenue: Number(form.revenue || 0),
          leads: Number(form.leads || 0),
          sales: Number(form.sales || 0),
          bookedCalls: Number(form.bookedCalls || 0),
        },
        overallStatus: form.overallStatus,
      });

      router.push(
        `/progress-review?businessProfileId=${targetBusinessId}&weeklyCheckinId=${checkin.id}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save weekly check-in.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="section-shell">
        <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <aside className="panel panel-roomy">
            <p className="eyebrow">Weekly Check-in</p>
            <h1 className="mt-4 text-5xl tracking-[-0.05em]">Review the week in under five minutes.</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 muted-copy">
              Keep the input light. The <strong>weekly review</strong> will turn your
              numbers, wins, blockers, and <strong>execution</strong> gaps into a sharper
              next-week plan.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {kpiSnapshot.map((item) => (
                <div className="metric-tile" key={item.label}>
                  <p className="text-sm muted-copy">{item.label}</p>
                  <p className="mt-2 text-2xl">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 metric-tile">
              <p className="text-sm muted-copy">Current business</p>
              <p className="mt-2 text-lg">{profile?.businessName ?? "No active business selected"}</p>
              <p className="mt-2 text-sm muted-copy">
                {targetBusinessId
                  ? <>This check-in will feed your <strong>progress review</strong> and next-week priorities.</>
                  : "Start with business setup before using the weekly review flow."}
              </p>
              {trackingSummary ? (
                <p className="mt-3 text-sm muted-copy">
                  Auto-filled from the last {trackingSummary.entryCount} <strong>daily tracking</strong> entries.
                </p>
              ) : null}
            </div>

            <div className="mt-8 panel-soft">
              <p className="eyebrow">Status Signal</p>
              <div className="mt-4 flex flex-wrap items-center gap-3">
                <span
                  className="border px-4 py-2 text-sm uppercase tracking-[0.16em]"
                  style={{
                    borderColor: "var(--border)",
                    backgroundColor: statusMeta[form.overallStatus].accent,
                  }}
                >
                  {selectedStatus?.label ?? form.overallStatus}
                </span>
              </div>
              <p className="mt-4 leading-7 muted-copy">{statusMeta[form.overallStatus].tone}</p>
            </div>

            {history.length > 0 ? (
              <div className="mt-8">
                <p className="eyebrow">Recent Check-ins</p>
                <div className="mt-4 grid gap-3">
                  {history.slice(0, 3).map((item) => (
                    <div className="metric-tile" key={item.id}>
                      <p className="text-sm muted-copy">Week of {item.weekStartDate.slice(0, 10)}</p>
                      <p className="mt-2">{item.overallStatus.replace("_", " ")}</p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </aside>

          <section className="panel panel-roomy">
            <div className="flex items-end justify-between gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
              <div>
                <p className="eyebrow">Step 1</p>
                <h2 className="mt-3 text-3xl tracking-[-0.04em]">Weekly check-in</h2>
              </div>
              {targetBusinessId ? (
                <Link className="ghost-button px-5 py-3" href={`/dashboard?businessProfileId=${targetBusinessId}`}>
                  Back to dashboard
                </Link>
              ) : null}
            </div>

            {error ? (
              <p className="mt-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            {loading ? (
              <p className="mt-8 muted-copy">Loading weekly check-in...</p>
            ) : (
              <form className="mt-8 grid gap-6" onSubmit={handleSubmit}>
                <section className="grid gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
                  <div className="flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="eyebrow">Week Snapshot</p>
                      <h3 className="mt-2 text-2xl tracking-[-0.04em]">Capture the core numbers first.</h3>
                    </div>
                    <label className="grid gap-2">
                      <span className="text-sm muted-copy">Week start date</span>
                      <input className="field" type="date" value={form.weekStartDate} onChange={(event) => setForm({ ...form, weekStartDate: event.target.value })} />
                    </label>
                  </div>
                  <div className="grid gap-4 md:grid-cols-4">
                    <label className="grid gap-2">
                      <span className="text-sm muted-copy">Revenue</span>
                      <input className="field" inputMode="numeric" value={form.revenue} onChange={(event) => setForm({ ...form, revenue: event.target.value.replace(/\D/g, "") })} />
                    </label>
                    <label className="grid gap-2">
                      <span className="text-sm muted-copy">Leads</span>
                      <input className="field" inputMode="numeric" value={form.leads} onChange={(event) => setForm({ ...form, leads: event.target.value.replace(/\D/g, "") })} />
                    </label>
                    <label className="grid gap-2">
                      <span className="text-sm muted-copy">Sales</span>
                      <input className="field" inputMode="numeric" value={form.sales} onChange={(event) => setForm({ ...form, sales: event.target.value.replace(/\D/g, "") })} />
                    </label>
                    <label className="grid gap-2">
                      <span className="text-sm muted-copy">Booked calls</span>
                      <input className="field" inputMode="numeric" value={form.bookedCalls} onChange={(event) => setForm({ ...form, bookedCalls: event.target.value.replace(/\D/g, "") })} />
                    </label>
                  </div>
                </section>

                <section className="grid gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
                  <div>
                    <p className="eyebrow">Reflection</p>
                    <h3 className="mt-2 text-2xl tracking-[-0.04em]">Write the clearest win and blocker.</h3>
                  </div>
                  <label className="grid gap-2">
                    <span className="text-sm muted-copy">Biggest win</span>
                    <textarea className="field min-h-28" placeholder="What worked unusually well this week?" value={form.biggestWin} onChange={(event) => setForm({ ...form, biggestWin: event.target.value })} />
                  </label>

                  <label className="grid gap-2">
                    <span className="text-sm muted-copy">Biggest blocker</span>
                    <textarea className="field min-h-28" placeholder="What slowed growth or execution down?" value={form.biggestBlocker} onChange={(event) => setForm({ ...form, biggestBlocker: event.target.value })} />
                  </label>
                </section>

                <section className="grid gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
                  <div>
                    <p className="eyebrow">Execution Notes</p>
                    <h3 className="mt-2 text-2xl tracking-[-0.04em]">Record what moved and what slipped.</h3>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <label className="grid gap-2">
                      <span className="text-sm muted-copy">Completed actions</span>
                      <textarea className="field min-h-28" placeholder="Which actions actually got done?" value={form.completedActions} onChange={(event) => setForm({ ...form, completedActions: event.target.value })} />
                    </label>
                    <label className="grid gap-2">
                      <span className="text-sm muted-copy">Missed actions</span>
                      <textarea className="field min-h-28" placeholder="What did not get finished, and why?" value={form.missedActions} onChange={(event) => setForm({ ...form, missedActions: event.target.value })} />
                    </label>
                  </div>
                </section>

                <section className="grid gap-4">
                  <div>
                    <p className="eyebrow">Week Signal</p>
                    <h3 className="mt-2 text-2xl tracking-[-0.04em]">Choose the overall status for the week.</h3>
                  </div>
                  <label className="grid gap-2">
                    <span className="text-sm muted-copy">Weekly status</span>
                    <select className="field" value={form.overallStatus} onChange={(event) => setForm({ ...form, overallStatus: event.target.value })}>
                      {statusOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </label>
                </section>

                <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-6" style={{ borderColor: "var(--border)" }}>
                  <p className="text-sm muted-copy">
                    This check-in will generate your <strong>weekly progress review</strong> and next priorities.
                  </p>
                  <div className="flex flex-wrap gap-3">
                  <button className="primary-button px-6 py-3" type="submit" disabled={submitting}>
                    {submitting ? "Generating review..." : "Submit check-in"}
                  </button>
                  {targetBusinessId ? (
                    <Link className="ghost-button px-6 py-3" href={`/progress-review?businessProfileId=${targetBusinessId}`}>
                      View latest progress
                    </Link>
                  ) : null}
                  </div>
                </div>
              </form>
            )}
          </section>
        </section>
      </section>
    </main>
  );
}

export default function WeeklyCheckinPage() {
  return (
    <Suspense fallback={<main className="page-shell"><section className="section-shell"><section className="panel p-8">Loading weekly check-in...</section></section></main>}>
      <WeeklyCheckinPageContent />
    </Suspense>
  );
}

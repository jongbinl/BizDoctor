"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiGet, apiPost } from "@/lib/api";
import { useAuthGuard } from "@/lib/use-auth-guard";
import {
  BusinessProfile,
  DailyTrackingEntry,
  DailyTrackingSummary,
  UserProfileResponse,
} from "@/lib/types";

function getTodayDate() {
  return new Date().toISOString().slice(0, 10);
}

function DailyTrackingPageContent() {
  const ready = useAuthGuard();
  const searchParams = useSearchParams();
  const businessProfileId = searchParams.get("businessProfileId");
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [summary, setSummary] = useState<DailyTrackingSummary | null>(null);
  const [history, setHistory] = useState<DailyTrackingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState({
    entryDate: getTodayDate(),
    revenue: "",
    leadCount: "",
    salesCount: "",
    visitorCount: "",
    bookedCallsCount: "",
    adSpend: "",
    blockerNote: "",
    notes: "",
  });

  useEffect(() => {
    let active = true;

    async function load() {
      const result = await apiGet<UserProfileResponse>("/users/me/profile");
      const currentProfile = result.latestBusinessProfile;
      const targetBusinessId = businessProfileId ?? currentProfile?.id;

      if (!active) {
        return;
      }

      setProfile(currentProfile);

      if (!targetBusinessId) {
        return;
      }

      const [summaryResult, historyResult] = await Promise.all([
        apiGet<DailyTrackingSummary>(`/business-profiles/${targetBusinessId}/daily-tracking/summary`),
        apiGet<DailyTrackingEntry[]>(`/business-profiles/${targetBusinessId}/daily-tracking`),
      ]);

      if (!active) {
        return;
      }

      setSummary(summaryResult);
      setHistory(historyResult);
    }

    load()
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load daily tracking.");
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
  const stats = useMemo(() => {
    if (!summary) {
      return [];
    }

    return [
      {
        label: "7-day revenue",
        value: `$${Math.round(summary.last7Days.revenue).toLocaleString()}`,
      },
      { label: "7-day leads", value: String(summary.last7Days.leadCount) },
      { label: "7-day sales", value: String(summary.last7Days.salesCount) },
      { label: "7-day calls", value: String(summary.last7Days.bookedCallsCount) },
    ];
  }, [summary]);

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
      setError("Create a business profile before using daily tracking.");
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      await apiPost<DailyTrackingEntry>("/daily-tracking", {
        businessProfileId: targetBusinessId,
        entryDate: form.entryDate,
        revenue: Number(form.revenue || 0),
        leadCount: Number(form.leadCount || 0),
        salesCount: Number(form.salesCount || 0),
        visitorCount: Number(form.visitorCount || 0),
        bookedCallsCount: Number(form.bookedCallsCount || 0),
        adSpend: Number(form.adSpend || 0),
        blockerNote: form.blockerNote,
        notes: form.notes,
      });

      const [summaryResult, historyResult] = await Promise.all([
        apiGet<DailyTrackingSummary>(`/business-profiles/${targetBusinessId}/daily-tracking/summary`),
        apiGet<DailyTrackingEntry[]>(`/business-profiles/${targetBusinessId}/daily-tracking`),
      ]);

      setSummary(summaryResult);
      setHistory(historyResult);
      setSuccess("Daily tracking entry saved.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save daily tracking.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="section-shell">
        <section className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
          <aside className="panel panel-roomy">
            <p className="eyebrow">Daily Tracking</p>
            <h1 className="mt-4 text-5xl tracking-[-0.05em]">Log the business rhythm, not just the result.</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 muted-copy">
              <strong>Daily tracking</strong> makes the <strong>weekly review</strong> smarter.
              Capture the numbers, the blocker, and any context worth remembering before the week
              blurs together.
            </p>

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {stats.map((item) => (
                <div className="metric-tile" key={item.label}>
                  <p className="text-sm muted-copy">{item.label}</p>
                  <p className="mt-2 text-2xl">{item.value}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 metric-tile">
              <p className="text-sm muted-copy">Active business</p>
              <p className="mt-2 text-lg">{profile?.businessName ?? "No active business selected"}</p>
              <p className="mt-2 text-sm muted-copy">
                The last 7 days will feed into your <strong>weekly check-in</strong> and{" "}
                <strong>progress review</strong>.
              </p>
            </div>

            {history.length > 0 ? (
              <div className="mt-8">
                <p className="eyebrow">Recent Entries</p>
                <div className="mt-4 grid gap-3">
                  {history.slice(0, 4).map((item) => (
                    <div className="metric-tile" key={item.id}>
                      <p className="text-sm muted-copy">{item.entryDate.slice(0, 10)}</p>
                      <p className="mt-2">
                        Revenue ${Math.round(Number(item.revenue ?? 0)).toLocaleString()}
                      </p>
                      <p className="mt-1 text-sm muted-copy">
                        Leads {item.leadCount ?? 0} / Sales {item.salesCount ?? 0}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </aside>

          <section className="panel panel-roomy">
            <div className="flex items-end justify-between gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
              <div>
                <p className="eyebrow">Step 0</p>
                <h2 className="mt-3 text-3xl tracking-[-0.04em]">Daily operating log</h2>
              </div>
              {targetBusinessId ? (
                <div className="flex flex-wrap gap-3">
                  <Link className="ghost-button px-5 py-3" href={`/weekly-checkin?businessProfileId=${targetBusinessId}`}>
                    Weekly check-in
                  </Link>
                  <Link className="ghost-button px-5 py-3" href={`/dashboard?businessProfileId=${targetBusinessId}`}>
                    Dashboard
                  </Link>
                </div>
              ) : null}
            </div>

            {error ? (
              <p className="mt-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            {success ? (
              <p className="mt-6 border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-700">
                {success}
              </p>
            ) : null}

            {loading ? (
              <p className="mt-8 muted-copy">Loading daily tracking...</p>
            ) : (
              <form className="mt-8 grid gap-6" onSubmit={handleSubmit}>
                <div className="grid gap-4 md:grid-cols-3">
                  <label className="grid gap-2">
                    <span className="text-sm muted-copy">Date</span>
                    <input className="field" type="date" value={form.entryDate} onChange={(event) => setForm({ ...form, entryDate: event.target.value })} />
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm muted-copy">Revenue</span>
                    <input className="field" inputMode="numeric" value={form.revenue} onChange={(event) => setForm({ ...form, revenue: event.target.value.replace(/[^\d.]/g, "") })} />
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm muted-copy">Ad spend</span>
                    <input className="field" inputMode="numeric" value={form.adSpend} onChange={(event) => setForm({ ...form, adSpend: event.target.value.replace(/[^\d.]/g, "") })} />
                  </label>
                </div>

                <div className="grid gap-4 md:grid-cols-4">
                  <label className="grid gap-2">
                    <span className="text-sm muted-copy">Leads</span>
                    <input className="field" inputMode="numeric" value={form.leadCount} onChange={(event) => setForm({ ...form, leadCount: event.target.value.replace(/\D/g, "") })} />
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm muted-copy">Sales</span>
                    <input className="field" inputMode="numeric" value={form.salesCount} onChange={(event) => setForm({ ...form, salesCount: event.target.value.replace(/\D/g, "") })} />
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm muted-copy">Visitors</span>
                    <input className="field" inputMode="numeric" value={form.visitorCount} onChange={(event) => setForm({ ...form, visitorCount: event.target.value.replace(/\D/g, "") })} />
                  </label>
                  <label className="grid gap-2">
                    <span className="text-sm muted-copy">Booked calls</span>
                    <input className="field" inputMode="numeric" value={form.bookedCallsCount} onChange={(event) => setForm({ ...form, bookedCallsCount: event.target.value.replace(/\D/g, "") })} />
                  </label>
                </div>

                <label className="grid gap-2">
                  <span className="text-sm muted-copy">Main blocker today</span>
                  <textarea className="field min-h-28" value={form.blockerNote} onChange={(event) => setForm({ ...form, blockerNote: event.target.value })} />
                </label>

                <label className="grid gap-2">
                  <span className="text-sm muted-copy">Notes</span>
                  <textarea className="field min-h-28" value={form.notes} onChange={(event) => setForm({ ...form, notes: event.target.value })} />
                </label>

                <div className="flex flex-wrap gap-3">
                  <button className="primary-button px-6 py-3" type="submit" disabled={submitting}>
                    {submitting ? "Saving..." : "Save daily entry"}
                  </button>
                  {targetBusinessId ? (
                    <Link className="ghost-button px-6 py-3" href={`/weekly-checkin?businessProfileId=${targetBusinessId}`}>
                      Continue to weekly check-in
                    </Link>
                  ) : null}
                </div>
              </form>
            )}
          </section>
        </section>
      </section>
    </main>
  );
}

export default function DailyTrackingPage() {
  return (
    <Suspense fallback={<main className="page-shell"><section className="section-shell"><section className="panel p-8">Loading daily tracking...</section></section></main>}>
      <DailyTrackingPageContent />
    </Suspense>
  );
}

"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiGet, apiPost } from "@/lib/api";
import { useAuthGuard } from "@/lib/use-auth-guard";
import {
  AnalysisReport,
  BusinessProfile,
  UserProfileResponse,
  WeeklyCheckin,
  WeeklyProgressReview,
} from "@/lib/types";

function readMetric(metrics: Record<string, unknown> | null | undefined, key: string) {
  const value = metrics?.[key];
  return typeof value === "number" ? value : 0;
}

const statusMeta: Record<
  WeeklyCheckin["overallStatus"],
  { label: string; tone: string; accent: string }
> = {
  on_track: {
    label: "On Track",
    tone: "The operating rhythm is holding and the week produced useful momentum.",
    accent: "rgba(32, 135, 90, 0.14)",
  },
  at_risk: {
    label: "At Risk",
    tone: "Progress is visible, but a few weak points are starting to slow the week down.",
    accent: "rgba(176, 122, 32, 0.16)",
  },
  off_track: {
    label: "Off Track",
    tone: "The week needs a reset before the current bottleneck compounds.",
    accent: "rgba(154, 44, 44, 0.16)",
  },
};

function formatChartValue(key: string, value: number) {
  if (key === "Revenue") {
    return `$${value.toLocaleString()}`;
  }

  return String(value);
}

function ProgressReviewPageContent() {
  const ready = useAuthGuard();
  const searchParams = useSearchParams();
  const businessProfileId = searchParams.get("businessProfileId");
  const weeklyCheckinId = searchParams.get("weeklyCheckinId");
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [checkin, setCheckin] = useState<WeeklyCheckin | null>(null);
  const [review, setReview] = useState<WeeklyProgressReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      const userProfile = await apiGet<UserProfileResponse>("/users/me/profile");
      const currentProfile = userProfile.latestBusinessProfile;
      const targetBusinessId = businessProfileId ?? currentProfile?.id;

      if (!active) {
        return;
      }

      setProfile(currentProfile);

      if (!targetBusinessId) {
        return;
      }

      const [latestReport, checkins] = await Promise.all([
        apiGet<AnalysisReport>(`/business-profiles/${targetBusinessId}/latest-report`),
        apiGet<WeeklyCheckin[]>(`/business-profiles/${targetBusinessId}/weekly-checkins`),
      ]);

      if (!active) {
        return;
      }

      setReport(latestReport);

      const targetCheckin =
        checkins.find((item) => item.id === weeklyCheckinId) ?? checkins[0] ?? null;
      setCheckin(targetCheckin);

      if (!targetCheckin) {
        return;
      }

      const generatedReview = await apiPost<WeeklyProgressReview>(
        "/weekly-progress-reviews/generate",
        {
          businessProfileId: targetBusinessId,
          weeklyCheckinId: targetCheckin.id,
        },
      );

      if (!active) {
        return;
      }

      setReview(generatedReview);
    }

    load()
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load progress review.");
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
  }, [businessProfileId, weeklyCheckinId]);

  const metrics = useMemo(() => {
    if (!checkin?.metricsJson) {
      return [];
    }

    return [
      { label: "Revenue", value: `$${readMetric(checkin.metricsJson, "revenue").toLocaleString()}` },
      { label: "Leads", value: String(readMetric(checkin.metricsJson, "leads")) },
      { label: "Sales", value: String(readMetric(checkin.metricsJson, "sales")) },
      { label: "Booked calls", value: String(readMetric(checkin.metricsJson, "bookedCalls")) },
    ];
  }, [checkin]);

  const metricBars = useMemo(() => {
    if (!checkin?.metricsJson) {
      return [];
    }

    const entries = [
      { label: "Revenue", value: readMetric(checkin.metricsJson, "revenue") },
      { label: "Leads", value: readMetric(checkin.metricsJson, "leads") },
      { label: "Sales", value: readMetric(checkin.metricsJson, "sales") },
      { label: "Booked calls", value: readMetric(checkin.metricsJson, "bookedCalls") },
    ];
    const maxValue = Math.max(...entries.map((entry) => entry.value), 1);

    return entries.map((entry) => ({
      ...entry,
      heightPercent: Math.max(12, Math.round((entry.value / maxValue) * 100)),
      displayValue: formatChartValue(entry.label, entry.value),
    }));
  }, [checkin]);

  const completionRate = useMemo(() => {
    if (!review?.actionSummary.total) {
      return 0;
    }

    return Math.round((review.actionSummary.completed / review.actionSummary.total) * 100);
  }, [review]);

  if (!ready) {
    return (
      <main className="page-shell">
        <section className="section-shell">
          <section className="panel panel-roomy-sm">Checking access...</section>
        </section>
      </main>
    );
  }

  return (
    <main className="page-shell">
      <section className="section-shell">
        <section className="panel panel-roomy">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
            <div>
              <p className="eyebrow">Progress Review</p>
              <h1 className="mt-3 text-4xl tracking-[-0.05em]">What changed this week, and what matters next.</h1>
            </div>
            <div className="flex flex-wrap gap-3">
              {profile?.id ? (
                <Link className="ghost-button px-5 py-3" href={`/weekly-checkin?businessProfileId=${profile.id}`}>
                  New weekly check-in
                </Link>
              ) : null}
              {profile?.id ? (
                <Link className="ghost-button px-5 py-3" href={`/dashboard?businessProfileId=${profile.id}`}>
                  Back to dashboard
                </Link>
              ) : null}
            </div>
          </div>

          {error ? (
            <section className="mt-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </section>
          ) : null}

          {loading ? (
            <p className="mt-8 muted-copy">Building weekly progress review...</p>
          ) : null}

          {!loading && !checkin ? (
            <section className="mt-8 panel-soft">
              <h2 className="text-2xl tracking-[-0.04em]">No weekly check-in yet</h2>
              <p className="mt-3 muted-copy">
                Submit a <strong>weekly check-in</strong> first so BizDoctor AI can generate a{" "}
                <strong>progress review</strong>.
              </p>
              {profile?.id ? (
                <Link className="primary-button mt-6 px-6 py-3" href={`/weekly-checkin?businessProfileId=${profile.id}`}>
                  Start weekly check-in
                </Link>
              ) : null}
            </section>
          ) : null}

          {checkin && review ? (
            <div className="mt-8 grid gap-6">
              <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                <article className="panel-soft">
                  <p className="eyebrow">Weekly Status</p>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <span
                      className="border px-4 py-2 text-sm uppercase tracking-[0.16em]"
                      style={{
                        borderColor: "var(--border)",
                        backgroundColor: statusMeta[checkin.overallStatus].accent,
                      }}
                    >
                      {statusMeta[checkin.overallStatus].label}
                    </span>
                    <span className="text-sm muted-copy">
                      Week of {checkin.weekStartDate.slice(0, 10)}
                    </span>
                  </div>
                  <p className="mt-5 text-sm uppercase tracking-[0.16em] muted-copy">
                    {statusMeta[checkin.overallStatus].tone}
                  </p>
                  <p className="mt-5 text-lg leading-8">{review.summary}</p>
                </article>

                <article className="panel-soft">
                  <p className="eyebrow">Execution Score</p>
                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    <div className="metric-tile">
                      <p className="text-sm muted-copy">Total actions</p>
                      <p className="mt-2 text-3xl">{review.actionSummary.total}</p>
                    </div>
                    <div className="metric-tile">
                      <p className="text-sm muted-copy">Completed</p>
                      <p className="mt-2 text-3xl">{review.actionSummary.completed}</p>
                    </div>
                    <div className="metric-tile">
                      <p className="text-sm muted-copy">Open</p>
                      <p className="mt-2 text-3xl">{review.actionSummary.open}</p>
                    </div>
                  </div>
                  <div className="mt-6">
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-sm muted-copy">Completion rate</p>
                      <p className="text-sm">{completionRate}%</p>
                    </div>
                    <div
                      className="mt-3 h-3 overflow-hidden rounded-full"
                      style={{ backgroundColor: "rgba(26, 26, 26, 0.08)" }}
                    >
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${completionRate}%`,
                          background:
                            "linear-gradient(90deg, rgba(91,140,255,0.95) 0%, rgba(91,140,255,0.45) 100%)",
                        }}
                      />
                    </div>
                  </div>
                  <p className="mt-5 text-sm muted-copy">
                    Source: {review.source === "llm" ? "AI-generated review" : "Rule-based fallback"}
                  </p>
                </article>
              </section>

              {metrics.length > 0 ? (
                <section className="panel-soft">
                  <p className="eyebrow">KPI Snapshot</p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {metrics.map((item) => (
                      <div className="metric-tile" key={item.label}>
                        <p className="text-sm muted-copy">{item.label}</p>
                        <p className="mt-2 text-2xl">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {metricBars.length > 0 ? (
                <section className="panel-soft">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="eyebrow">Performance Shape</p>
                      <p className="mt-2 text-lg">A quick read on how this week was distributed.</p>
                    </div>
                    <p className="text-sm muted-copy">Weekly check-in metrics</p>
                  </div>
                  <div className="mt-6 grid h-72 grid-cols-4 items-end gap-4">
                    {metricBars.map((item) => (
                      <div className="flex h-full flex-col justify-end gap-3" key={item.label}>
                        <div
                          className="rounded-sm"
                          style={{
                            height: `${item.heightPercent}%`,
                            background:
                              item.label === "Revenue"
                                ? "linear-gradient(180deg, rgba(91,140,255,0.9) 0%, rgba(91,140,255,0.35) 100%)"
                                : "linear-gradient(180deg, rgba(26,26,26,0.85) 0%, rgba(26,26,26,0.22) 100%)",
                          }}
                          title={`${item.label}: ${item.displayValue}`}
                        />
                        <div>
                          <p className="text-xs muted-copy">{item.label}</p>
                          <p className="mt-1 text-sm">{item.displayValue}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
                <article className="panel-soft">
                  <p className="eyebrow">Bottleneck Shift</p>
                  <p className="mt-5 text-lg leading-8">{review.bottleneckShift}</p>

                  {report ? (
                    <div className="mt-6 metric-tile">
                      <p className="text-sm muted-copy">Latest diagnosis context</p>
                      <p className="mt-2 leading-7">{report.snapshotSummary}</p>
                    </div>
                  ) : null}
                </article>

                <article className="panel-soft">
                  <p className="eyebrow">Next Week Priorities</p>
                  <div className="mt-5 grid gap-4">
                    {review.nextWeekPriorities.map((priority, index) => (
                      <div className="metric-tile" key={priority}>
                        <p className="text-sm muted-copy">Priority {index + 1}</p>
                        <p className="mt-2 text-lg leading-7">{priority}</p>
                      </div>
                    ))}
                  </div>
                </article>
              </section>

              <section className="grid gap-6 lg:grid-cols-2">
                <article className="panel-soft">
                  <p className="eyebrow">Biggest Win</p>
                  <p className="mt-5 text-lg leading-8">{checkin.wins || "No win recorded."}</p>
                </article>
                <article className="panel-soft">
                  <p className="eyebrow">Biggest Blocker</p>
                  <p className="mt-5 text-lg leading-8">{checkin.blockers || "No blocker recorded."}</p>
                </article>
              </section>

              <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
                <article className="panel-soft">
                  <p className="eyebrow">Weekly Read</p>
                  <div className="mt-5 grid gap-4">
                    <div className="metric-tile">
                      <p className="text-sm muted-copy">Business</p>
                      <p className="mt-2 text-lg">{profile?.businessName ?? "Active business"}</p>
                    </div>
                    <div className="metric-tile">
                      <p className="text-sm muted-copy">Current status</p>
                      <p className="mt-2 text-lg">{statusMeta[checkin.overallStatus].label}</p>
                    </div>
                    <div className="metric-tile">
                      <p className="text-sm muted-copy">Action momentum</p>
                      <p className="mt-2 text-lg">
                        {review.actionSummary.completed} completed / {review.actionSummary.total} total
                      </p>
                    </div>
                  </div>
                </article>

                <article className="panel-soft">
                  <p className="eyebrow">Why This Matters</p>
                  <p className="mt-5 text-lg leading-8">
                    This review is most useful when it compresses the week into one clear operating
                    insight: what improved, what stalled, and what deserves attention first next week
                    through <strong>tracking</strong>, <strong>execution</strong>, and{" "}
                    <strong>review</strong>.
                  </p>
                  <div className="mt-6 grid gap-4">
                    <div className="metric-tile">
                      <p className="text-sm muted-copy">Signal</p>
                      <p className="mt-2">
                        {review.source === "llm"
                          ? <>AI interpreted your weekly signals and latest <strong>diagnosis</strong> together.</>
                          : <>This review is running on the fallback logic layer.</>}
                      </p>
                    </div>
                  </div>
                </article>
              </section>
            </div>
          ) : null}
        </section>
      </section>
    </main>
  );
}

export default function ProgressReviewPage() {
  return (
    <Suspense fallback={<main className="page-shell"><section className="section-shell"><section className="panel p-8">Loading progress review...</section></section></main>}>
      <ProgressReviewPageContent />
    </Suspense>
  );
}

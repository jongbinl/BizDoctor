"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { apiGet, apiPatch, apiPost } from "@/lib/api";
import { getStoredUser } from "@/lib/session";
import { useAuthGuard } from "@/lib/use-auth-guard";
import {
  ActionItem,
  AnalysisReport,
  BusinessProfile,
  DailyTrackingSummary,
  UserProfileResponse,
  WeeklyCheckin,
  WeeklyProgressReview,
} from "@/lib/types";

const stageLabels: Record<string, string> = {
  idea: "Idea",
  early_operation: "Early Operation",
  growth_stage: "Growth Stage",
};

const goalLabels: Record<string, string> = {
  increase_revenue: "Increase Revenue",
  acquire_customers: "Acquire Customers",
  improve_operations: "Improve Operations",
  strengthen_brand: "Strengthen Brand",
  reduce_costs: "Reduce Costs",
};

function formatRevenueRange(value: string) {
  const [low = "", high = ""] = value.split("_");

  if (!low || !high) {
    return value;
  }

  return `$${Number(low).toLocaleString()} - $${Number(high).toLocaleString()}`;
}

function formatTrackedCurrency(value: number) {
  return `$${Math.round(value).toLocaleString()}`;
}

function formatChartDate(value: string) {
  const date = new Date(value);

  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

function DashboardPageContent() {
  const ready = useAuthGuard();
  const searchParams = useSearchParams();
  const businessProfileId = searchParams.get("businessProfileId");
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [profile, setProfile] = useState<BusinessProfile | null>(null);
  const [trackingSummary, setTrackingSummary] = useState<DailyTrackingSummary | null>(null);
  const [latestCheckin, setLatestCheckin] = useState<WeeklyCheckin | null>(null);
  const [latestReview, setLatestReview] = useState<WeeklyProgressReview | null>(null);
  const [actionItems, setActionItems] = useState<ActionItem[]>([]);
  const [updatingActionId, setUpdatingActionId] = useState<string | null>(null);
  const [creatingAction, setCreatingAction] = useState(false);
  const [newActionTitle, setNewActionTitle] = useState("");
  const [newActionDescription, setNewActionDescription] = useState("");
  const [newActionPriority, setNewActionPriority] = useState<ActionItem["priority"]>("high");
  const [newActionTimelineDays, setNewActionTimelineDays] = useState("7");
  const [error, setError] = useState<string | null>(null);
  const [hasReport, setHasReport] = useState(true);

  useEffect(() => {
    let active = true;
    const user = getStoredUser();

    if (!user) {
      return;
    }

    apiGet<UserProfileResponse>("/users/me/profile")
      .then(async (result) => {
        if (!active) {
          return;
        }

        setProfile(result.latestBusinessProfile);

        const targetBusinessId = businessProfileId ?? result.latestBusinessProfile?.id;

        if (!targetBusinessId) {
          return;
        }

        const [latestReport, summary, checkins, actions] = await Promise.all([
          apiGet<AnalysisReport>(`/business-profiles/${targetBusinessId}/latest-report`).catch(
            (err) => {
              const message = err instanceof Error ? err.message : "";

              if (message.includes("Latest report not found")) {
                return null;
              }

              throw err;
            },
          ),
          apiGet<DailyTrackingSummary>(`/business-profiles/${targetBusinessId}/daily-tracking/summary`),
          apiGet<WeeklyCheckin[]>(`/business-profiles/${targetBusinessId}/weekly-checkins`),
          apiGet<ActionItem[]>(`/business-profiles/${targetBusinessId}/action-items`),
        ]);

        if (!active) {
          return;
        }

        setReport(latestReport);
        setHasReport(Boolean(latestReport));
        setTrackingSummary(summary);
        setLatestCheckin(checkins[0] ?? null);
        setActionItems(actions);

        if (checkins[0] && latestReport) {
          const review = await apiPost<WeeklyProgressReview>("/weekly-progress-reviews/generate", {
            businessProfileId: targetBusinessId,
            weeklyCheckinId: checkins[0].id,
          });

          if (!active) {
            return;
          }

          setLatestReview(review);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err instanceof Error ? err.message : "Failed to load dashboard.");
        }
      });

    return () => {
      active = false;
    };
  }, [businessProfileId]);

  const activeBusinessProfileId = businessProfileId ?? profile?.id ?? null;

  async function updateActionStatus(actionId: string, status: ActionItem["status"]) {
    setUpdatingActionId(actionId);

    try {
      const previous = actionItems.find((item) => item.id === actionId) ?? null;
      const updated = await apiPatch<ActionItem>(`/action-items/${actionId}`, { status });
      setActionItems((current) =>
        current.map((item) => (item.id === actionId ? updated : item)),
      );
      setLatestReview((current) => {
        if (!current || !previous || previous.status === updated.status) {
          return current;
        }

        const next = { ...current, actionSummary: { ...current.actionSummary } };
        const wasOpen = previous.status !== "completed";
        const isOpen = updated.status !== "completed";

        if (wasOpen && !isOpen) {
          next.actionSummary.completed += 1;
          next.actionSummary.open = Math.max(0, next.actionSummary.open - 1);
        }

        if (!wasOpen && isOpen) {
          next.actionSummary.completed = Math.max(0, next.actionSummary.completed - 1);
          next.actionSummary.open += 1;
        }

        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update action item.");
    } finally {
      setUpdatingActionId(null);
    }
  }

  async function createActionItem() {
    if (!activeBusinessProfileId) {
      setError("Choose a business profile before adding an action item.");
      return;
    }

    const title = newActionTitle.trim();
    const description = newActionDescription.trim();
    const timelineDays = Number(newActionTimelineDays);

    if (!title) {
      setError("Add a title for the action item.");
      return;
    }

    if (!Number.isFinite(timelineDays) || timelineDays < 1) {
      setError("Timeline must be at least 1 day.");
      return;
    }

    setCreatingAction(true);

    try {
      const created = await apiPost<ActionItem>("/action-items", {
        businessProfileId: activeBusinessProfileId,
        title,
        description: description || undefined,
        priority: newActionPriority,
        timelineDays,
      });

      setActionItems((current) => [created, ...current]);
      setLatestReview((current) =>
        current
          ? {
              ...current,
              actionSummary: {
                ...current.actionSummary,
                total: current.actionSummary.total + 1,
                open: current.actionSummary.open + 1,
              },
            }
          : current,
      );
      setNewActionTitle("");
      setNewActionDescription("");
      setNewActionPriority("high");
      setNewActionTimelineDays("7");
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create action item.");
    } finally {
      setCreatingAction(false);
    }
  }

  const openActionItems = useMemo(
    () => actionItems.filter((item) => item.status !== "completed"),
    [actionItems],
  );
  const completedActionItems = useMemo(
    () => actionItems.filter((item) => item.status === "completed"),
    [actionItems],
  );

  const kpiCards = useMemo(() => {
    if (!trackingSummary) {
      return [];
    }

    return [
      {
        label: "7-day revenue",
        value: formatTrackedCurrency(trackingSummary.last7Days.revenue),
      },
      { label: "7-day leads", value: String(trackingSummary.last7Days.leadCount) },
      { label: "7-day sales", value: String(trackingSummary.last7Days.salesCount) },
      { label: "7-day calls", value: String(trackingSummary.last7Days.bookedCallsCount) },
    ];
  }, [trackingSummary]);

  const nextStep = useMemo(() => {
    if (!profile) {
      return {
        eyebrow: "Get Started",
        title: "Start with a diagnosis to generate your first operating plan.",
        description:
          <>Your first <strong>diagnosis</strong> creates the business snapshot, action plan, and KPI focus that the rest of the dashboard uses.</>,
        reasonLabel: "Why this is next",
        reason:
          <>Nothing else in BizDoctor AI is useful until the system understands your business stage, bottlenecks, and priorities through <strong>diagnosis</strong>.</>,
        primaryLabel: "New diagnosis",
        primaryHref: "/setup",
        secondaryLabel: null,
        secondaryHref: null,
      };
    }

    if (!report) {
      return {
        eyebrow: "Next Best Step",
        title: "Run a new diagnosis before using the weekly workflow.",
        description:
          <>You need a current <strong>diagnosis</strong> first so BizDoctor AI can generate a strategy, action items, and the right KPI focus for this business.</>,
        reasonLabel: "Why this is next",
        reason:
          <>Without a current <strong>diagnosis</strong>, the dashboard can show activity, but it cannot tell you what deserves attention first.</>,
        primaryLabel: "New diagnosis",
        primaryHref: "/setup",
        secondaryLabel: null,
        secondaryHref: null,
      };
    }

    if (!trackingSummary || trackingSummary.entryCount === 0) {
      return {
        eyebrow: "Next Best Step",
        title: "Start daily tracking so this dashboard can measure real progress.",
        description:
          <>You already have a <strong>diagnosis</strong>. The next step is logging your daily revenue, leads, sales, and blockers so <strong>weekly reviews</strong> are grounded in actual business activity.</>,
        reasonLabel: "Why this is next",
        reason:
          <>Your <strong>diagnosis</strong> gave you direction. <strong>Daily tracking</strong> is what turns that direction into measurable signals instead of guesswork.</>,
        primaryLabel: "Daily tracking",
        primaryHref: `/daily-tracking?businessProfileId=${profile.id}`,
        secondaryLabel: "Re-run diagnosis",
        secondaryHref: "/setup",
      };
    }

    if (!latestCheckin) {
      return {
        eyebrow: "Next Best Step",
        title: "You have diagnosis data and tracking data. Now submit your weekly check-in.",
        description:
          <>Your <strong>weekly check-in</strong> turns the last 7 days into a clear operating read by combining numbers, wins, blockers, and <strong>execution</strong> notes.</>,
        reasonLabel: "Why this is next",
        reason:
          <><strong>Tracking</strong> tells you what happened each day. The <strong>weekly check-in</strong> is what helps the system interpret that week as a business pattern.</>,
        primaryLabel: "Weekly check-in",
        primaryHref: `/weekly-checkin?businessProfileId=${profile.id}`,
        secondaryLabel: "Daily tracking",
        secondaryHref: `/daily-tracking?businessProfileId=${profile.id}`,
      };
    }

    return {
      eyebrow: "Next Best Step",
      title: "Review this week’s progress and decide what deserves focus next.",
      description:
        <>You’ve completed the core weekly loop. Use the <strong>progress review</strong> to understand what changed, then return to <strong>daily tracking</strong> to keep the next cycle moving.</>,
      reasonLabel: "Why this is next",
      reason:
        <>At this stage, the most valuable move is not collecting more inputs. It is turning this week into a clear decision through <strong>progress review</strong>.</>,
      primaryLabel: "Progress review",
      primaryHref: `/progress-review?businessProfileId=${profile.id}`,
      secondaryLabel: "Daily tracking",
      secondaryHref: `/daily-tracking?businessProfileId=${profile.id}`,
    };
  }, [latestCheckin, profile, report, trackingSummary]);

  const revenueTrend = useMemo(() => {
    if (!trackingSummary?.items?.length) {
      return [];
    }

    const recentItems = [...trackingSummary.items]
      .sort((left, right) => left.entryDate.localeCompare(right.entryDate))
      .slice(-7);
    const maxRevenue = Math.max(
      ...recentItems.map((item) => Number(item.revenue ?? 0)),
      1,
    );

    return recentItems.map((item) => {
      const value = Number(item.revenue ?? 0);
      return {
        key: item.id,
        label: formatChartDate(item.entryDate),
        value,
        displayValue: formatTrackedCurrency(value),
        heightPercent: Math.max(10, Math.round((value / maxRevenue) * 100)),
      };
    });
  }, [trackingSummary]);

  const leadTrend = useMemo(() => {
    if (!trackingSummary?.items?.length) {
      return [];
    }

    const recentItems = [...trackingSummary.items]
      .sort((left, right) => left.entryDate.localeCompare(right.entryDate))
      .slice(-7);
    const maxLeads = Math.max(...recentItems.map((item) => item.leadCount ?? 0), 1);

    return recentItems.map((item) => {
      const value = item.leadCount ?? 0;
      return {
        key: item.id,
        label: formatChartDate(item.entryDate),
        value,
        displayValue: `${value} lead${value === 1 ? "" : "s"}`,
        heightPercent: Math.max(10, Math.round((value / maxLeads) * 100)),
      };
    });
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

  return (
    <main className="page-shell">
      <section className="section-shell">
        <section className="panel panel-roomy">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
            <div>
              <p className="eyebrow">Operating Dashboard</p>
              <h1 className="mt-3 text-4xl tracking-[-0.05em]">Your business this week, in one view.</h1>
            </div>
            <Link className="ghost-button px-5 py-3" href="/setup">
              New diagnosis
            </Link>
          </div>

          {!businessProfileId ? (
            <p className="mt-8 muted-copy">
              Start from <Link className="underline" href="/setup">business setup</Link> to generate a report and an action plan.
            </p>
          ) : null}

          {error ? <p className="mt-8 text-red-700">{error}</p> : null}

          {!error && !hasReport && profile ? (
            <section className="mt-8 panel-soft">
              <p className="eyebrow">Diagnosis Needed</p>
              <h2 className="mt-3 text-2xl tracking-[-0.04em]">
                You have not completed your first diagnosis yet.
              </h2>
              <p className="mt-4 leading-7 muted-copy">
                Start a <strong>new diagnosis</strong> to generate your business snapshot,
                action plan, and KPI focus. Once that is done, this dashboard will begin
                showing your report, actions, and weekly operating insights.
              </p>
            </section>
          ) : null}

          {profile ? (
            <section className="mt-8 grid gap-4 lg:grid-cols-4">
              <article className="metric-tile p-5">
                <p className="text-sm muted-copy">Business</p>
                <p className="mt-2 text-lg">{profile.businessName}</p>
              </article>
              <article className="metric-tile p-5">
                <p className="text-sm muted-copy">Stage</p>
                <p className="mt-2 text-lg">{stageLabels[profile.businessStage] ?? profile.businessStage}</p>
              </article>
              <article className="metric-tile p-5">
                <p className="text-sm muted-copy">Revenue range</p>
                <p className="mt-2 text-lg">{formatRevenueRange(profile.monthlyRevenueRange)}</p>
              </article>
              <article className="metric-tile p-5">
                <p className="text-sm muted-copy">Primary goal</p>
                <p className="mt-2 text-lg">{goalLabels[profile.primaryGoal] ?? profile.primaryGoal}</p>
              </article>
            </section>
          ) : null}

          {profile ? (
            <div className="mt-8 border-b pb-6" style={{ borderColor: "var(--border)" }}>
              <p className="eyebrow">More Actions</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link className="ghost-button px-5 py-3" href={`/daily-tracking?businessProfileId=${profile.id}`}>
                  Daily tracking
                </Link>
                <Link className="ghost-button px-5 py-3" href={`/weekly-checkin?businessProfileId=${profile.id}`}>
                  Weekly check-in
                </Link>
                <Link className="ghost-button px-5 py-3" href={`/progress-review?businessProfileId=${profile.id}`}>
                  Progress review
                </Link>
                <Link className="ghost-button px-5 py-3" href={`/setup`}>
                  Re-run diagnosis
                </Link>
              </div>
            </div>
          ) : null}

          <section className="mt-6 panel-soft">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl">
                <p className="eyebrow">{nextStep.eyebrow}</p>
                <h2 className="mt-2 text-2xl tracking-[-0.04em]">
                  {nextStep.title}
                </h2>
                <p className="mt-4 leading-7 muted-copy">
                  {nextStep.description}
                </p>
                <div className="mt-5 metric-tile">
                  <p className="text-sm muted-copy">{nextStep.reasonLabel}</p>
                  <p className="mt-2 leading-7">{nextStep.reason}</p>
                </div>
              </div>
              <div className="grid min-w-72 gap-3">
                <Link className="primary-button px-5 py-3 text-center" href={nextStep.primaryHref}>
                  {nextStep.primaryLabel}
                </Link>
                {nextStep.secondaryLabel && nextStep.secondaryHref ? (
                  <Link className="ghost-button px-5 py-3 text-center" href={nextStep.secondaryHref}>
                    {nextStep.secondaryLabel}
                  </Link>
                ) : null}
              </div>
            </div>
          </section>

          {report || trackingSummary || latestReview ? (
            <div className="mt-8 grid gap-6">
              {latestReview ? (
                <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
                  <article className="panel-soft">
                    <p className="eyebrow">Weekly Status</p>
                    <div className="mt-4 flex flex-wrap items-center gap-3">
                      <span className="border px-4 py-2 text-sm uppercase tracking-[0.16em]" style={{ borderColor: "var(--border)" }}>
                        {latestCheckin?.overallStatus.replace("_", " ") ?? "No check-in"}
                      </span>
                      {latestCheckin ? (
                        <span className="text-sm muted-copy">
                          Week of {latestCheckin.weekStartDate.slice(0, 10)}
                        </span>
                      ) : null}
                    </div>
                    <p className="mt-5 text-lg leading-8">{latestReview.summary}</p>
                  </article>

                  <article className="panel-soft">
                    <p className="eyebrow">Execution Score</p>
                    <div className="mt-4 grid gap-4 sm:grid-cols-3">
                      <div className="metric-tile">
                        <p className="text-sm muted-copy">Actions</p>
                        <p className="mt-2 text-3xl">{latestReview.actionSummary.total}</p>
                      </div>
                      <div className="metric-tile">
                        <p className="text-sm muted-copy">Completed</p>
                        <p className="mt-2 text-3xl">{latestReview.actionSummary.completed}</p>
                      </div>
                      <div className="metric-tile">
                        <p className="text-sm muted-copy">Open</p>
                        <p className="mt-2 text-3xl">{latestReview.actionSummary.open}</p>
                      </div>
                    </div>
                  </article>
                </section>
              ) : null}

              {kpiCards.length > 0 ? (
                <section className="panel-soft">
                  <p className="eyebrow">7-Day KPI Snapshot</p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {kpiCards.map((item) => (
                      <div className="metric-tile" key={item.label}>
                        <p className="text-sm muted-copy">{item.label}</p>
                        <p className="mt-2 text-2xl">{item.value}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}

              {revenueTrend.length > 0 || leadTrend.length > 0 ? (
                <section className="grid gap-6 lg:grid-cols-2">
                  {revenueTrend.length > 0 ? (
                    <article className="panel-soft">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="eyebrow">Revenue Trend</p>
                          <p className="mt-2 text-lg">Daily revenue across the last 7 entries</p>
                        </div>
                        <p className="text-sm muted-copy">
                          Last 7 tracked days
                        </p>
                      </div>
                      <div className="mt-6 grid h-64 grid-cols-7 items-end gap-3">
                        {revenueTrend.map((item) => (
                          <div className="flex h-full flex-col justify-end gap-3" key={item.key}>
                            <div
                              className="rounded-sm"
                              style={{
                                height: `${item.heightPercent}%`,
                                background:
                                  "linear-gradient(180deg, rgba(91,140,255,0.85) 0%, rgba(91,140,255,0.35) 100%)",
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
                    </article>
                  ) : null}

                  {leadTrend.length > 0 ? (
                    <article className="panel-soft">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <p className="eyebrow">Lead Flow</p>
                          <p className="mt-2 text-lg">Lead volume by tracked day</p>
                        </div>
                        <p className="text-sm muted-copy">
                          Last 7 tracked days
                        </p>
                      </div>
                      <div className="mt-6 grid h-64 grid-cols-7 items-end gap-3">
                        {leadTrend.map((item) => (
                          <div className="flex h-full flex-col justify-end gap-3" key={item.key}>
                            <div
                              className="rounded-sm"
                              style={{
                                height: `${item.heightPercent}%`,
                                background:
                                  "linear-gradient(180deg, rgba(26,26,26,0.85) 0%, rgba(26,26,26,0.22) 100%)",
                              }}
                              title={`${item.label}: ${item.displayValue}`}
                            />
                            <div>
                              <p className="text-xs muted-copy">{item.label}</p>
                              <p className="mt-1 text-sm">{item.value}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </article>
                  ) : null}
                </section>
              ) : null}

              <section className="grid gap-6 lg:grid-cols-[0.92fr_1.08fr]">
                <article className="panel-soft">
                  <p className="eyebrow">Latest Diagnosis</p>
                  <p className="mt-5 text-lg leading-8">
                    {report?.snapshotSummary ?? "Run a diagnosis to generate a business snapshot."}
                  </p>

                  {latestReview ? (
                    <div className="mt-6 metric-tile">
                      <p className="text-sm muted-copy">Bottleneck shift</p>
                      <p className="mt-2 leading-7">{latestReview.bottleneckShift}</p>
                    </div>
                  ) : null}
                </article>

                <article className="panel-soft">
                  <p className="eyebrow">Open Actions</p>
                  <div className="mt-5 grid gap-3 border-b pb-5" style={{ borderColor: "var(--border)" }}>
                    <input
                      className="field"
                      onChange={(event) => setNewActionTitle(event.target.value)}
                      placeholder="Add a manual action title"
                      value={newActionTitle}
                    />
                    <textarea
                      className="field min-h-24"
                      onChange={(event) => setNewActionDescription(event.target.value)}
                      placeholder="Optional notes or expected outcome"
                      value={newActionDescription}
                    />
                    <div className="grid gap-3 md:grid-cols-[0.8fr_0.6fr_0.6fr]">
                      <select
                        className="field"
                        onChange={(event) =>
                          setNewActionPriority(event.target.value as ActionItem["priority"])
                        }
                        value={newActionPriority}
                      >
                        <option value="high">High priority</option>
                        <option value="medium">Medium priority</option>
                        <option value="low">Low priority</option>
                      </select>
                      <input
                        className="field"
                        inputMode="numeric"
                        min="1"
                        onChange={(event) => setNewActionTimelineDays(event.target.value)}
                        placeholder="Timeline days"
                        type="number"
                        value={newActionTimelineDays}
                      />
                      <button
                        className="primary-button px-5 py-3"
                        disabled={creatingAction}
                        onClick={createActionItem}
                        type="button"
                      >
                        Add action
                      </button>
                    </div>
                  </div>
                  <div className="mt-5 grid gap-4">
                    {openActionItems.length ? (
                      openActionItems.map((task, index) => (
                        <div className="metric-tile" key={task.id}>
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <p className="text-sm muted-copy">Priority {index + 1}</p>
                            <span className="border px-3 py-1 text-xs uppercase tracking-[0.16em]" style={{ borderColor: "var(--border)" }}>
                              {task.priority.replace("_", " ")}
                            </span>
                          </div>
                          <p className="mt-2 text-lg">{task.title}</p>
                          {task.description ? <p className="mt-2 muted-copy">{task.description}</p> : null}
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              className="ghost-button px-4 py-2 text-sm"
                              disabled={updatingActionId === task.id}
                              onClick={() => updateActionStatus(task.id, "in_progress")}
                              type="button"
                            >
                              In progress
                            </button>
                            <button
                              className="ghost-button px-4 py-2 text-sm"
                              disabled={updatingActionId === task.id}
                              onClick={() => updateActionStatus(task.id, "completed")}
                              type="button"
                            >
                              Mark complete
                            </button>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="metric-tile">
                        <p className="text-sm muted-copy">No open actions</p>
                        <p className="mt-2">Complete a diagnosis or add manual actions to build your next 7-day plan.</p>
                      </div>
                    )}
                  </div>
                </article>
              </section>

              <section className="panel-soft">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <p className="eyebrow">Completed Actions</p>
                  <p className="text-sm muted-copy">
                    {completedActionItems.length} completed
                  </p>
                </div>
                <div className="mt-5 grid gap-4 lg:grid-cols-2">
                  {completedActionItems.length ? (
                    completedActionItems.slice(0, 6).map((task) => (
                      <div className="metric-tile" key={task.id}>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <p className="text-sm muted-copy">
                            {task.source === "ai_generated" ? "AI action" : "Manual action"}
                          </p>
                          <span
                            className="border px-3 py-1 text-xs uppercase tracking-[0.16em]"
                            style={{ borderColor: "var(--border)" }}
                          >
                            Completed
                          </span>
                        </div>
                        <p className="mt-2 text-lg">{task.title}</p>
                        {task.description ? (
                          <p className="mt-2 muted-copy">{task.description}</p>
                        ) : null}
                        <p className="mt-3 text-sm muted-copy">
                          Timeline: {task.timelineDays} day{task.timelineDays === 1 ? "" : "s"}
                        </p>
                      </div>
                    ))
                  ) : (
                    <div className="metric-tile">
                      <p className="text-sm muted-copy">No completed actions yet</p>
                      <p className="mt-2">
                        Finish an action to start building visible momentum here.
                      </p>
                    </div>
                  )}
                </div>
              </section>

              {latestReview ? (
                <section className="panel-soft">
                  <p className="eyebrow">Next Week Priorities</p>
                  <div className="mt-5 grid gap-4 lg:grid-cols-3">
                    {latestReview.nextWeekPriorities.map((priority, index) => (
                      <div className="metric-tile" key={priority}>
                        <p className="text-sm muted-copy">Priority {index + 1}</p>
                        <p className="mt-2 text-lg leading-7">{priority}</p>
                      </div>
                    ))}
                  </div>
                </section>
              ) : null}
            </div>
          ) : businessProfileId && !error ? (
            <p className="mt-8 muted-copy">Loading dashboard...</p>
          ) : null}
        </section>
      </section>
    </main>
  );
}

export default function DashboardPage() {
  return (
    <Suspense fallback={<main className="page-shell"><section className="section-shell"><section className="panel p-8">Loading dashboard...</section></section></main>}>
      <DashboardPageContent />
    </Suspense>
  );
}

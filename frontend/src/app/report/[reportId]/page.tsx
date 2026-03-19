"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { apiGet } from "@/lib/api";
import { useAuthGuard } from "@/lib/use-auth-guard";
import { AnalysisReport } from "@/lib/types";

function ReportPageContent() {
  const params = useParams<{ reportId: string }>();
  const ready = useAuthGuard();
  const searchParams = useSearchParams();
  const businessProfileId = searchParams.get("businessProfileId");
  const [report, setReport] = useState<AnalysisReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiGet<AnalysisReport>(`/reports/${params.reportId}`)
      .then(setReport)
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load report.");
      });
  }, [params.reportId]);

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
        <section className="panel overflow-hidden">
          <div className="enterprise-grid">
            <header className="grid-pattern flex min-h-[420px] flex-col justify-between px-8 py-10 md:px-12 md:py-12">
              <div>
                <p className="eyebrow">Generated Report</p>
                <h1 className="headline-display mt-5 text-[3.6rem] md:text-[4.6rem]">
                  Business performance review
                </h1>
              </div>

              {report ? (
                <p className="max-w-2xl text-[1.35rem] leading-8 text-[#1a202a]">
                  {report.snapshotSummary}
                </p>
              ) : null}
            </header>

            <div className="card-grid grid grid-cols-1 md:grid-cols-2">
              <div className="bg-white p-8">
                <p className="eyebrow">Strengths</p>
                <ul className="mt-5 space-y-4 muted-copy">
                  {report?.strengths.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <div className="bg-white p-8">
                <p className="eyebrow">Critical Issues</p>
                <ul className="mt-5 space-y-4 muted-copy">
                  {report?.criticalIssues.map((item) => <li key={item}>{item}</li>)}
                </ul>
              </div>
              <div className="bg-white p-8">
                <p className="eyebrow">7 Day Action Plan</p>
                <div className="mt-5 space-y-5">
                  {report?.sevenDayPlan.map((item) => (
                    <div key={item.title}>
                      <strong>{item.title}</strong>
                      <p className="mt-2 muted-copy">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white p-8">
                <p className="eyebrow">30 Day Growth Plan</p>
                <div className="mt-5 space-y-5">
                  {report?.thirtyDayPlan.map((item) => (
                    <div key={item.title}>
                      <strong>{item.title}</strong>
                      <p className="mt-2 muted-copy">{item.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {error ? (
          <section className="panel mt-6 p-8 text-red-700">{error}</section>
        ) : null}

        {report ? (
          <section className="mt-6 grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
            <article className="panel panel-roomy">
              <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
                <div>
                  <p className="eyebrow">KPI Recommendations</p>
                  <h2 className="mt-3 text-3xl tracking-[-0.04em]">What to track next</h2>
                </div>
                <div className="flex flex-wrap gap-3">
                  {businessProfileId ? (
                    <Link className="ghost-button px-5 py-3" href={`/dashboard?businessProfileId=${businessProfileId}`}>
                      Open dashboard
                    </Link>
                  ) : null}
                  <Link className="ghost-button px-5 py-3" href="/setup">
                    Start another diagnosis
                  </Link>
                </div>
              </div>

              <div className="mt-8 space-y-4">
                {report.kpiRecommendations.map((item) => (
                  <div className="metric-tile p-5" key={item.name}>
                    <strong>{item.name}</strong>
                    <p className="mt-2 muted-copy">{item.reason}</p>
                  </div>
                ))}
              </div>
            </article>

            <article className="panel panel-roomy">
              <p className="eyebrow">Scorecard</p>
              <h2 className="mt-3 text-3xl tracking-[-0.04em]">Diagnostic scoring</h2>
              <div className="mt-8 grid gap-4">
                {Object.entries(report.scorecard).map(([key, value]) => (
                  <div className="metric-tile flex items-end justify-between gap-4 p-5" key={key}>
                    <div>
                      <p className="text-sm uppercase tracking-[0.12em] text-[var(--muted-soft)]">
                        {key.replace(/([A-Z])/g, " $1")}
                      </p>
                      <p className="mt-2 text-3xl tracking-[-0.04em]">{value}/5</p>
                    </div>
                  </div>
                ))}
              </div>
            </article>
          </section>
        ) : (
          <section className="panel mt-6 p-8">
            <p className="muted-copy">Loading report...</p>
          </section>
        )}
      </section>
    </main>
  );
}

export default function ReportPage() {
  return (
    <Suspense fallback={<main className="page-shell"><section className="section-shell"><section className="panel panel-roomy-sm">Loading report...</section></section></main>}>
      <ReportPageContent />
    </Suspense>
  );
}

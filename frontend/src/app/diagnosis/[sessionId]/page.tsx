"use client";

import { FormEvent, Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { apiGet, apiPost } from "@/lib/api";
import { useAuthGuard } from "@/lib/use-auth-guard";
import {
  CompleteDiagnosisResponse,
  DiagnosisQuestion,
  DiagnosisSessionState,
} from "@/lib/types";

function buildInitialAnswer(question: DiagnosisQuestion | null) {
  if (!question) {
    return "";
  }

  if (question.answerType === "multi_select") {
    return [] as string[];
  }

  return "";
}

function DiagnosisPageContent() {
  const params = useParams<{ sessionId: string }>();
  const router = useRouter();
  const ready = useAuthGuard();
  const searchParams = useSearchParams();
  const businessProfileId = searchParams.get("businessProfileId");

  const [session, setSession] = useState<DiagnosisSessionState | null>(null);
  const [answer, setAnswer] = useState<string | string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [completing, setCompleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function loadSession() {
    const nextSession = await apiGet<DiagnosisSessionState>(
      `/diagnosis-sessions/${params.sessionId}`,
    );
    setSession(nextSession);
    setAnswer(buildInitialAnswer(nextSession.nextQuestion));
  }

  useEffect(() => {
    loadSession().catch((err) => {
      setError(err instanceof Error ? err.message : "Failed to load session.");
    });
  }, [params.sessionId]);

  const progressLabel = useMemo(() => {
    if (!session) {
      return "Loading";
    }

    return `${session.answeredCount ?? 0} / ${session.totalQuestions}`;
  }, [session]);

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

    if (!session?.nextQuestion) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const payload =
        session.nextQuestion.answerType === "multi_select"
          ? {
              questionKey: session.nextQuestion.questionKey,
              answerText: Array.isArray(answer) ? answer.join(", ") : "",
              answerJson: { values: Array.isArray(answer) ? answer : [] },
            }
          : {
              questionKey: session.nextQuestion.questionKey,
              answerText: String(answer),
            };

      await apiPost(`/diagnosis-sessions/${params.sessionId}/answers`, payload);
      await loadSession();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save answer.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleComplete() {
    setCompleting(true);
    setError(null);

    try {
      const result = await apiPost<CompleteDiagnosisResponse>(
        `/diagnosis-sessions/${params.sessionId}/complete`,
        {},
      );
      router.push(
        `/report/${result.generated.report.id}?businessProfileId=${result.generated.report.businessProfileId}`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to complete diagnosis.");
    } finally {
      setCompleting(false);
    }
  }

  function toggleMultiValue(option: string) {
    setAnswer((current) => {
      const values = Array.isArray(current) ? current : [];
      return values.includes(option)
        ? values.filter((value) => value !== option)
        : [...values, option];
    });
  }

  const question = session?.nextQuestion;

  return (
    <main className="page-shell">
      <section className="section-shell">
        <section className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <section className="panel panel-roomy">
            <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
              <div>
                <p className="eyebrow">Diagnosis Session</p>
                <h1 className="mt-3 text-4xl tracking-[-0.05em]">Adaptive interview flow</h1>
              </div>
              <span className="border px-4 py-2 text-sm" style={{ borderColor: "var(--border)" }}>
                {progressLabel}
              </span>
            </div>

            {error ? (
              <p className="mt-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            {question ? (
              <form className="mt-8" onSubmit={handleSubmit}>
                <div className="panel-soft p-6 md:p-8">
                  <p className="eyebrow">{question.category}</p>
                  <h2 className="mt-4 max-w-3xl text-[2.25rem] leading-tight tracking-[-0.04em]">
                    {question.question}
                  </h2>
                  <p className="mt-4 max-w-2xl muted-copy">{question.goal}</p>

                  {question.answerType === "textarea" || question.answerType === "text" ? (
                    <textarea
                      className="field mt-8 min-h-48"
                      value={Array.isArray(answer) ? "" : answer}
                      onChange={(event) => setAnswer(event.target.value)}
                      required={question.required}
                    />
                  ) : null}

                  {question.answerType === "number" ? (
                    <input
                      className="field mt-8"
                      type="number"
                      min={1}
                      value={Array.isArray(answer) ? "" : answer}
                      onChange={(event) => setAnswer(event.target.value)}
                      required={question.required}
                    />
                  ) : null}

                  {question.answerType === "single_select" && question.options ? (
                    <div className="mt-8 grid gap-3">
                      {question.options.map((option) => (
                        <label
                          className="metric-tile flex cursor-pointer items-center gap-3 px-4 py-4"
                          key={String(option)}
                        >
                          <input
                            checked={!Array.isArray(answer) && answer === String(option)}
                            name={question.questionKey}
                            type="radio"
                            value={String(option)}
                            onChange={(event) => setAnswer(event.target.value)}
                          />
                          <span>{String(option)}</span>
                        </label>
                      ))}
                    </div>
                  ) : null}

                  {question.answerType === "multi_select" && question.options ? (
                    <div className="mt-8 grid gap-3 sm:grid-cols-2">
                      {question.options.map((option) => {
                        const value = String(option);
                        const values = Array.isArray(answer) ? answer : [];
                        const active = values.includes(value);

                        return (
                          <button
                            className="metric-tile px-4 py-4 text-left"
                            key={value}
                            style={{
                              borderColor: active ? "var(--accent)" : "var(--border)",
                              background: active ? "var(--accent-soft)" : "rgba(255,255,255,0.86)",
                            }}
                            type="button"
                            onClick={() => toggleMultiValue(value)}
                          >
                            {value}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </div>

                <div className="mt-6 flex flex-wrap gap-3">
                  <button className="primary-button px-6 py-3" type="submit" disabled={submitting}>
                    {submitting ? "Saving..." : "Save answer"}
                  </button>
                  <button className="ghost-button px-6 py-3" type="button" onClick={handleComplete} disabled={completing}>
                    {completing ? "Generating..." : "Generate report now"}
                  </button>
                </div>
              </form>
            ) : (
              <div className="mt-8 panel-soft p-8">
                <h2 className="text-3xl tracking-[-0.04em]">All current questions answered</h2>
                <p className="mt-3 muted-copy">
                  The session is ready for report generation.
                </p>
                <button className="primary-button mt-6 px-6 py-3" type="button" onClick={handleComplete} disabled={completing}>
                  {completing ? "Generating..." : "Generate report"}
                </button>
              </div>
            )}
          </section>

          <aside className="panel panel-roomy">
            <p className="eyebrow">Session Context</p>
            <div className="mt-6 space-y-5">
              <div className="metric-tile p-5">
                <p className="text-sm muted-copy">Adaptive logic</p>
                <p className="mt-2">
                  Questions shift by business stage, industry, acquisition behavior,
                  profitability signals, and founder dependency.
                </p>
              </div>
              <div className="metric-tile p-5">
                <p className="text-sm muted-copy">Session ID</p>
                <p className="mt-2 break-all font-mono text-sm">{params.sessionId}</p>
              </div>
              {businessProfileId ? (
                <Link className="ghost-button inline-block px-5 py-3" href={`/dashboard?businessProfileId=${businessProfileId}`}>
                  View dashboard
                </Link>
              ) : null}
            </div>
          </aside>
        </section>
      </section>
    </main>
  );
}

export default function DiagnosisPage() {
  return (
    <Suspense fallback={<main className="page-shell"><section className="section-shell"><section className="panel panel-roomy-sm">Loading diagnosis...</section></section></main>}>
      <DiagnosisPageContent />
    </Suspense>
  );
}

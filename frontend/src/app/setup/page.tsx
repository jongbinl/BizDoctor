"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiPatch, apiPost } from "@/lib/api";
import { IndustryPicker } from "@/components/industry-picker";
import { BusinessProfile, UserRecord } from "@/lib/types";
import {
  getStoredAccessToken,
  getStoredBusinessProfile,
  getStoredUser,
  setStoredBusinessProfile,
} from "@/lib/session";
import { useAuthGuard } from "@/lib/use-auth-guard";

const stages = [
  { value: "idea", label: "Idea" },
  { value: "early_operation", label: "Early Operation" },
  { value: "growth_stage", label: "Growth Stage" },
];

const goals = [
  { value: "increase_revenue", label: "Increase Revenue" },
  { value: "acquire_customers", label: "Acquire Customers" },
  { value: "improve_operations", label: "Improve Operations" },
  { value: "strengthen_brand", label: "Strengthen Brand" },
  { value: "reduce_costs", label: "Reduce Costs" },
];

function parseRevenueRange(value: string) {
  const [low = "", high = ""] = value.split("_");
  return { low, high };
}

function toNumericInput(value: string) {
  return value.replace(/\D/g, "");
}

export default function SetupPage() {
  const router = useRouter();
  const ready = useAuthGuard();
  const [currentUser, setCurrentUser] = useState<UserRecord | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    businessName: "BizDoctor Demo",
    industry: "general_service",
    businessStage: "early_operation",
    monthlyRevenueLow: "1000",
    monthlyRevenueHigh: "5000",
    teamSize: "1",
    primaryGoal: "increase_revenue",
  });

  useEffect(() => {
    const user = getStoredUser();
    const token = getStoredAccessToken();
    const business = getStoredBusinessProfile();

    if (!user || !token) {
      router.push("/auth");
      return;
    }

    setCurrentUser(user);

    if (business) {
      setForm({
        businessName: business.businessName,
        industry: business.industry,
        businessStage: business.businessStage,
        ...(() => {
          const range = parseRevenueRange(business.monthlyRevenueRange);
          return {
            monthlyRevenueLow: range.low,
            monthlyRevenueHigh: range.high,
          };
        })(),
        teamSize: String(business.teamSize),
        primaryGoal: business.primaryGoal,
      });
    }
  }, [router]);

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
    if (!currentUser) {
      return;
    }
    setSubmitting(true);
    setError(null);

    try {
      if (!form.monthlyRevenueLow || !form.monthlyRevenueHigh) {
        throw new Error("Please enter both low and high monthly revenue values.");
      }

      if (Number(form.monthlyRevenueLow) > Number(form.monthlyRevenueHigh)) {
        throw new Error("Low range cannot be higher than high range.");
      }

      const monthlyRevenueRange = `${form.monthlyRevenueLow}_${form.monthlyRevenueHigh}`;
      const existingBusiness = getStoredBusinessProfile();
      const business = existingBusiness
        ? await apiPatch<BusinessProfile>(`/business-profiles/${existingBusiness.id}`, {
            businessName: form.businessName,
            industry: form.industry,
            businessStage: form.businessStage,
            monthlyRevenueRange,
            teamSize: Number(form.teamSize),
            primaryGoal: form.primaryGoal,
          })
        : await apiPost<BusinessProfile>("/business-profiles", {
            businessName: form.businessName,
            industry: form.industry,
            businessStage: form.businessStage,
            monthlyRevenueRange,
            teamSize: Number(form.teamSize),
            primaryGoal: form.primaryGoal,
          });

      setStoredBusinessProfile(business);

      const session = await apiPost<{ sessionId: string }>("/diagnosis-sessions", {
        businessProfileId: business.id,
      });

      router.push(`/diagnosis/${session.sessionId}?businessProfileId=${business.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Setup failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="section-shell">
        <section className="grid gap-6 lg:grid-cols-[0.9fr_1.1fr]">
          <aside className="panel panel-roomy">
            <p className="eyebrow">Engagement Setup</p>
            <h1 className="mt-4 text-5xl tracking-[-0.05em]">Prepare the diagnostic context.</h1>
            <p className="mt-6 max-w-xl text-lg leading-8 muted-copy">
              Your account information is already loaded. Use this step to confirm or update
              the active business profile before starting a diagnosis.
            </p>

            <div className="mt-10 space-y-4">
              <div className="metric-tile p-4">
                <p className="text-sm muted-copy">Signed in as</p>
                <p className="mt-2">{currentUser?.fullName || "Unknown user"}</p>
                <p className="mt-1 text-sm muted-copy">{currentUser?.email}</p>
              </div>
            </div>
          </aside>

          <section className="panel panel-roomy">
            <div className="flex items-end justify-between gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
              <div>
                <p className="eyebrow">Step 1</p>
                <h2 className="mt-3 text-3xl tracking-[-0.04em]">Business setup</h2>
              </div>
            </div>

            {error ? (
              <p className="mt-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <form className="mt-8 grid gap-5 md:grid-cols-2" onSubmit={handleSubmit}>
              <label className="grid gap-2">
                <span className="text-sm muted-copy">Business name</span>
                <input className="field" value={form.businessName} onChange={(event) => setForm({ ...form, businessName: event.target.value })} />
              </label>
              <IndustryPicker
                label="Industry"
                onChange={(value) => setForm({ ...form, industry: value })}
                value={form.industry}
              />
              <label className="grid gap-2">
                <span className="text-sm muted-copy">Business stage</span>
                <select className="field" value={form.businessStage} onChange={(event) => setForm({ ...form, businessStage: event.target.value })}>
                  {stages.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid gap-2">
                <span className="text-sm muted-copy">Monthly revenue range</span>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    className="field"
                    inputMode="numeric"
                    placeholder="Low"
                    value={form.monthlyRevenueLow}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        monthlyRevenueLow: toNumericInput(event.target.value),
                      })
                    }
                  />
                  <input
                    className="field"
                    inputMode="numeric"
                    placeholder="High"
                    value={form.monthlyRevenueHigh}
                    onChange={(event) =>
                      setForm({
                        ...form,
                        monthlyRevenueHigh: toNumericInput(event.target.value),
                      })
                    }
                  />
                </div>
              </div>
              <label className="grid gap-2">
                <span className="text-sm muted-copy">Team size</span>
                <input className="field" type="number" min={1} value={form.teamSize} onChange={(event) => setForm({ ...form, teamSize: event.target.value })} />
              </label>
              <label className="grid gap-2">
                <span className="text-sm muted-copy">Primary goal</span>
                <select className="field" value={form.primaryGoal} onChange={(event) => setForm({ ...form, primaryGoal: event.target.value })}>
                  {goals.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
              <div className="md:col-span-2 flex justify-end">
                <button className="primary-button px-6 py-3" type="submit" disabled={submitting}>
                  {submitting ? "Creating..." : "Start diagnosis"}
                </button>
              </div>
            </form>
          </section>
        </section>
      </section>
    </main>
  );
}

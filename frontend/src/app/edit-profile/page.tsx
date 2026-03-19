"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiGet, apiPatch } from "@/lib/api";
import { IndustryPicker } from "@/components/industry-picker";
import {
  BusinessProfile,
  ProfileUpdateResult,
  UserProfileResponse,
  UserRecord,
} from "@/lib/types";
import {
  getStoredBusinessProfile,
  getStoredAccessToken,
  getStoredUser,
  setStoredBusinessProfile,
  setStoredUser,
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

export default function EditProfilePage() {
  const router = useRouter();
  const ready = useAuthGuard();
  const [user, setUser] = useState<UserRecord | null>(null);
  const [business, setBusiness] = useState<BusinessProfile | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    businessName: "",
    industry: "general_service",
    businessStage: "early_operation",
    monthlyRevenueLow: "1000",
    monthlyRevenueHigh: "5000",
    teamSize: "1",
    primaryGoal: "increase_revenue",
  });

  useEffect(() => {
    const storedUser = getStoredUser();
    const token = getStoredAccessToken();
    const storedBusiness = getStoredBusinessProfile();

    if (!storedUser || !token) {
      router.push("/auth");
      return;
    }

    apiGet<UserProfileResponse>("/users/me/profile")
      .then((profile) => {
        setStoredUser(profile.user);
        setStoredBusinessProfile(profile.latestBusinessProfile);
        setUser(profile.user);
        setBusiness(profile.latestBusinessProfile);
        setForm({
          fullName: profile.user.fullName ?? "",
          email: profile.user.email,
          businessName: profile.latestBusinessProfile?.businessName ?? "",
          industry: profile.latestBusinessProfile?.industry ?? storedBusiness?.industry ?? "general_service",
          businessStage:
            profile.latestBusinessProfile?.businessStage ?? storedBusiness?.businessStage ?? "early_operation",
          ...(() => {
            const range = parseRevenueRange(
              profile.latestBusinessProfile?.monthlyRevenueRange ??
                storedBusiness?.monthlyRevenueRange ??
                "1000_5000",
            );
            return {
              monthlyRevenueLow: range.low,
              monthlyRevenueHigh: range.high,
            };
          })(),
          teamSize: String(profile.latestBusinessProfile?.teamSize ?? storedBusiness?.teamSize ?? 1),
          primaryGoal:
            profile.latestBusinessProfile?.primaryGoal ?? storedBusiness?.primaryGoal ?? "increase_revenue",
        });
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load profile.");
      });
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

    if (!user) {
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess(null);

    try {
      if (!form.monthlyRevenueLow || !form.monthlyRevenueHigh) {
        throw new Error("Please enter both low and high monthly revenue values.");
      }

      if (Number(form.monthlyRevenueLow) > Number(form.monthlyRevenueHigh)) {
        throw new Error("Low range cannot be higher than high range.");
      }

      const updatedUser = await apiPatch<UserRecord>("/users/me", {
        fullName: form.fullName,
        email: form.email,
      });
      setStoredUser(updatedUser);
      setUser(updatedUser);

      let updatedBusiness: BusinessProfile | null = business;

      if (business) {
        const monthlyRevenueRange = `${form.monthlyRevenueLow}_${form.monthlyRevenueHigh}`;
        updatedBusiness = await apiPatch<BusinessProfile>(`/business-profiles/${business.id}`, {
          businessName: form.businessName,
          industry: form.industry,
          businessStage: form.businessStage,
          monthlyRevenueRange,
          teamSize: Number(form.teamSize),
          primaryGoal: form.primaryGoal,
        });
      }

      if (updatedBusiness) {
        setStoredBusinessProfile(updatedBusiness);
        setBusiness(updatedBusiness);
      }

      const result: ProfileUpdateResult = {
        user: updatedUser,
        business: updatedBusiness,
      };

      setSuccess(
        result.business
          ? "Changes saved. Your account and business profile are up to date."
          : "Changes saved. Your account information is up to date.",
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update profile.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="section-shell">
        <section className="panel panel-roomy">
          <div className="flex flex-wrap items-end justify-between gap-4 border-b pb-6" style={{ borderColor: "var(--border)" }}>
            <div>
              <p className="eyebrow">Profile Management</p>
              <h1 className="mt-3 text-4xl tracking-[-0.05em]">Edit account and business profile</h1>
            </div>
          </div>

          {error ? (
            <p className="mt-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </p>
          ) : null}

          {success ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border border-green-300 bg-green-50 px-4 py-3 text-sm text-green-800">
              <span>{success}</span>
              <div className="flex gap-3">
                {business ? (
                  <button
                    className="ghost-button px-4 py-2"
                    type="button"
                    onClick={() => router.push(`/dashboard?businessProfileId=${business.id}`)}
                  >
                    Go to dashboard
                  </button>
                ) : null}
                <button
                  className="ghost-button px-4 py-2"
                  type="button"
                  onClick={() => router.push("/setup")}
                >
                  Start diagnosis
                </button>
              </div>
            </div>
          ) : null}

          <form className="mt-8 grid gap-5 md:grid-cols-2" onSubmit={handleSubmit}>
            <label className="grid gap-2">
              <span className="text-sm muted-copy">Full name</span>
              <input className="field" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
            </label>
            <label className="grid gap-2">
              <span className="text-sm muted-copy">Email</span>
              <input className="field" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
            </label>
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
                {submitting ? "Saving..." : "Save changes"}
              </button>
            </div>
          </form>
        </section>
      </section>
    </main>
  );
}

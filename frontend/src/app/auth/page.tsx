"use client";

import { FormEvent, useState } from "react";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { apiGet, apiPost } from "@/lib/api";
import {
  LoginResponse,
  UserProfileResponse,
  UserSignupResponse,
} from "@/lib/types";
import {
  getStoredAccessToken,
  setStoredAccessToken,
  setStoredBusinessProfile,
  setStoredUser,
} from "@/lib/session";

type Mode = "login" | "signup";

export default function AuthPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState({
    fullName: "",
    email: "",
    password: "",
  });

  useEffect(() => {
    if (getStoredAccessToken()) {
      router.replace("/dashboard");
    }
  }, [router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const result =
        mode === "signup"
          ? await apiPost<UserSignupResponse>("/auth/signup", {
              fullName: form.fullName,
              email: form.email,
              password: form.password,
            })
          : await apiPost<LoginResponse>("/auth/login", {
              email: form.email,
              password: form.password,
            });

      setStoredAccessToken(result.accessToken);

      const profile = await apiGet<UserProfileResponse>("/users/me/profile");
      setStoredUser(profile.user);
      setStoredBusinessProfile(profile.latestBusinessProfile);

      if (profile.latestBusinessProfile) {
        router.push(`/dashboard?businessProfileId=${profile.latestBusinessProfile.id}`);
      } else {
        router.push("/setup");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell">
      <section className="section-shell">
        <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
          <aside className="panel panel-roomy">
            <p className="eyebrow">Account Access</p>
            <h1 className="mt-4 text-5xl tracking-[-0.05em]">
              Sign in to continue the consulting workflow.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-8 muted-copy">
              Use an existing account to continue from your latest business profile,
              or create a new account and move straight into setup.
            </p>
          </aside>

          <section className="panel panel-roomy">
            <div className="flex gap-2 border-b pb-6" style={{ borderColor: "var(--border)" }}>
              <button
                className={mode === "login" ? "primary-button px-5 py-3" : "ghost-button px-5 py-3"}
                type="button"
                onClick={() => setMode("login")}
              >
                Log in with existing account
              </button>
              <button
                className={mode === "signup" ? "primary-button px-5 py-3" : "ghost-button px-5 py-3"}
                type="button"
                onClick={() => setMode("signup")}
              >
                Sign up for new account
              </button>
            </div>

            {error ? (
              <p className="mt-6 border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-700">
                {error}
              </p>
            ) : null}

            <form className="mt-8 grid gap-5" onSubmit={handleSubmit}>
              {mode === "signup" ? (
                <label className="grid gap-2">
                  <span className="text-sm muted-copy">Full name</span>
                  <input className="field" value={form.fullName} onChange={(event) => setForm({ ...form, fullName: event.target.value })} />
                </label>
              ) : null}

              <label className="grid gap-2">
                <span className="text-sm muted-copy">Email</span>
                <input className="field" type="email" value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} />
              </label>

              <label className="grid gap-2">
                <span className="text-sm muted-copy">Password</span>
                <input className="field" type="password" value={form.password} onChange={(event) => setForm({ ...form, password: event.target.value })} />
              </label>

              <div className="flex justify-end">
                <button className="primary-button px-6 py-3" type="submit" disabled={submitting}>
                  {submitting ? "Working..." : mode === "login" ? "Log in" : "Create account"}
                </button>
              </div>
            </form>
          </section>
        </section>
      </section>
    </main>
  );
}

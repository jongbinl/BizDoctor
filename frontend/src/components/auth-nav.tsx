"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { apiGet } from "@/lib/api";
import {
  addSessionListener,
  clearStoredSession,
  getStoredAccessToken,
  getStoredBusinessProfile,
  getStoredUser,
} from "@/lib/session";
import {
  DailyTrackingSummary,
  UserProfileResponse,
  UserRecord,
  WeeklyCheckin,
} from "@/lib/types";

type NextStepLink = {
  href: string;
  label: string;
};

export function AuthNav() {
  const [user, setUser] = useState<UserRecord | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [nextStep, setNextStep] = useState<NextStepLink | null>(null);

  useEffect(() => {
    let active = true;

    const syncState = async () => {
      setUser(getStoredUser());
      const token = getStoredAccessToken();
      const authenticated = Boolean(token);
      setIsAuthenticated(authenticated);

      if (!authenticated) {
        setNextStep(null);
        return;
      }

      const storedBusiness = getStoredBusinessProfile();

      try {
        const profile = await apiGet<UserProfileResponse>("/users/me/profile");

        if (!active) {
          return;
        }

        const businessProfile = profile.latestBusinessProfile ?? storedBusiness;

        if (!businessProfile) {
          setNextStep({ href: "/setup", label: "Next Step: New diagnosis" });
          return;
        }

        try {
          await apiGet(`/business-profiles/${businessProfile.id}/latest-report`);
        } catch {
          if (active) {
            setNextStep({ href: "/setup", label: "Next Step: New diagnosis" });
          }
          return;
        }

        const [trackingSummary, checkins] = await Promise.all([
          apiGet<DailyTrackingSummary>(
            `/business-profiles/${businessProfile.id}/daily-tracking/summary`,
          ).catch(() => null),
          apiGet<WeeklyCheckin[]>(`/business-profiles/${businessProfile.id}/weekly-checkins`).catch(
            () => [],
          ),
        ]);

        if (!active) {
          return;
        }

        if (!trackingSummary || trackingSummary.entryCount === 0) {
          setNextStep({
            href: `/daily-tracking?businessProfileId=${businessProfile.id}`,
            label: "Next Step: Daily tracking",
          });
          return;
        }

        if (!checkins.length) {
          setNextStep({
            href: `/weekly-checkin?businessProfileId=${businessProfile.id}`,
            label: "Next Step: Weekly check-in",
          });
          return;
        }

        setNextStep({
          href: `/progress-review?businessProfileId=${businessProfile.id}`,
          label: "Next Step: Progress review",
        });
      } catch {
        if (active) {
          setNextStep({ href: "/dashboard", label: "Next Step: Dashboard" });
        }
      }
    };

    void syncState();
    const removeListener = addSessionListener(() => {
      void syncState();
    });

    return () => {
      active = false;
      removeListener();
    };
  }, []);

  function handleLogout() {
    clearStoredSession();
    setUser(null);
    setIsAuthenticated(false);
    setNextStep(null);
    window.location.href = "/auth";
  }

  return (
    <nav className="topnav">
      {isAuthenticated ? (
        <>
          {nextStep ? (
            <Link className="topnav-next-step" href={nextStep.href}>
              {nextStep.label}
            </Link>
          ) : null}
          <span className="text-sm text-[var(--muted)]">
            {user?.fullName || user?.email || "Signed in"}
          </span>
          <Link href="/edit-profile">Edit Profile</Link>
          <Link href="/dashboard">Dashboard</Link>
          <button className="ghost-button px-4 py-2 text-sm" type="button" onClick={handleLogout}>
            Log out
          </button>
        </>
      ) : (
        <>
          <Link href="/auth">Auth</Link>
          <Link href="/setup">Setup</Link>
        </>
      )}
      <a href="/api-docs" target="_blank" rel="noreferrer">
        API Docs
      </a>
    </nav>
  );
}

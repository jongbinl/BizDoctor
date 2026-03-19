import { BusinessProfile, UserRecord } from "./types";

const TOKEN_KEY = "bizdoctor.accessToken";
const USER_KEY = "bizdoctor.currentUser";
const BUSINESS_KEY = "bizdoctor.currentBusinessProfile";
const SESSION_EVENT = "bizdoctor-session-change";

function notifySessionChange() {
  if (typeof window === "undefined") {
    return;
  }

  window.dispatchEvent(new Event(SESSION_EVENT));
}

export function getStoredAccessToken(): string | null {
  if (typeof window === "undefined") {
    return null;
  }

  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredAccessToken(token: string) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(TOKEN_KEY, token);
  notifySessionChange();
}

export function getStoredUser(): UserRecord | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(USER_KEY);
  return raw ? (JSON.parse(raw) as UserRecord) : null;
}

export function setStoredUser(user: UserRecord) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(USER_KEY, JSON.stringify(user));
  notifySessionChange();
}

export function getStoredBusinessProfile(): BusinessProfile | null {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.localStorage.getItem(BUSINESS_KEY);
  return raw ? (JSON.parse(raw) as BusinessProfile) : null;
}

export function setStoredBusinessProfile(profile: BusinessProfile | null) {
  if (typeof window === "undefined") {
    return;
  }

  if (!profile) {
    window.localStorage.removeItem(BUSINESS_KEY);
    notifySessionChange();
    return;
  }

  window.localStorage.setItem(BUSINESS_KEY, JSON.stringify(profile));
  notifySessionChange();
}

export function clearStoredSession() {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.localStorage.removeItem(BUSINESS_KEY);
  notifySessionChange();
}

export function addSessionListener(listener: () => void) {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  window.addEventListener("storage", listener);
  window.addEventListener(SESSION_EVENT, listener);

  return () => {
    window.removeEventListener("storage", listener);
    window.removeEventListener(SESSION_EVENT, listener);
  };
}

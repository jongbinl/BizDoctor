"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getStoredAccessToken } from "./session";

export function useAuthGuard() {
  const router = useRouter();
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const token = getStoredAccessToken();

    if (!token) {
      router.replace("/auth");
      return;
    }

    setReady(true);
  }, [router]);

  return ready;
}

"use client";

import { useEffect } from "react";

/** Registers the offline service worker. It is skipped in development so hot reload keeps working. */
export default function ServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js").catch(() => {
      // The app works without it; it is just not available offline.
    });
  }, []);
  return null;
}

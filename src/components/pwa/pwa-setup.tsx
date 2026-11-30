"use client";

import { useEffect, useState } from "react";
import { Share, X } from "lucide-react";

const DISMISS_KEY = "wm-ios-install-dismissed";

/**
 * Registers the service worker (production only: in dev it would cache stale bundles) and,
 * on iPhone/iPad Safari, explains how to install, since iOS never shows an install prompt.
 */
export function PwaSetup() {
  const [showIosHint, setShowIosHint] = useState(false);

  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {
        // Not fatal: the app works without it, it just can't be installed or show the offline page
      });
    }

    const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;
    if (isIos && !isStandalone && !localStorage.getItem(DISMISS_KEY)) {
      // Deferred so the first paint isn't blocked by the banner
      const timer = setTimeout(() => setShowIosHint(true), 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  if (!showIosHint) return null;

  return (
    <div role="dialog" aria-label="Install WairaManager" className="card fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex items-start gap-3 p-4 shadow-lg">
      <div className="flex-1 text-sm">
        <p className="font-medium">Install WairaManager</p>
        <p className="text-muted">
          Tap <Share size={14} className="inline align-text-bottom" aria-label="Share" /> and then{" "}
          <strong>Add to Home Screen</strong>.
        </p>
      </div>
      <button
        type="button"
        className="btn-ghost p-1"
        aria-label="Dismiss"
        onClick={() => {
          localStorage.setItem(DISMISS_KEY, "1");
          setShowIosHint(false);
        }}
      >
        <X size={18} />
      </button>
    </div>
  );
}

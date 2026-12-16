"use client";

import Script from "next/script";
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import LiveTracker from "@/components/LiveTracker";
import Link from "@/components/PageTransitionLink";
import {
  analyticsConsentCookie,
  analyticsMeasurementId,
  readAnalyticsConsent,
  type AnalyticsConsent,
} from "@/lib/analytics-consent";

const SettingsContext = createContext<(trigger: HTMLButtonElement) => void>(() => {});
const disableKey = `ga-disable-${analyticsMeasurementId}` as const;
const preferenceMaxAge = 180 * 24 * 60 * 60;

type AnalyticsWindow = Window & {
  [disableKey]?: boolean;
  __tomatoPrivate?: boolean;
};

function removeAnalyticsCookies() {
  const names = ["_ga", `_ga_${analyticsMeasurementId.slice(2)}`];
  const hostname = window.location.hostname.split(".");
  const domains = hostname.slice(0, -1).map((_, index) => hostname.slice(index).join("."));

  for (const name of names) {
    const expired = `${name}=; Max-Age=0; Path=/`;
    document.cookie = expired;
    for (const domain of domains) document.cookie = `${expired}; Domain=${domain}`;
  }
}

export function CookieSettingsButton({ className }: { className?: string }) {
  const openSettings = useContext(SettingsContext);
  return (
    <button type="button" className={className} onClick={(event) => openSettings(event.currentTarget)}>
      Cookie settings
    </button>
  );
}

export default function CookieConsent({ children }: { children: ReactNode }) {
  const [consent, setConsent] = useState<AnalyticsConsent | null>();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [privatePage, setPrivatePage] = useState(false);
  const settingsTrigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLElement>(null);

  useEffect(() => {
    const analyticsWindow = window as AnalyticsWindow;
    const sync = () => {
      const current = readAnalyticsConsent(document.cookie);
      analyticsWindow[disableKey] = current !== "accepted" || !!analyticsWindow.__tomatoPrivate;
      setPrivatePage(!!analyticsWindow.__tomatoPrivate);
      setConsent(current);
    };

    sync();
    window.addEventListener("focus", sync);
    return () => window.removeEventListener("focus", sync);
  }, []);

  useEffect(() => {
    if (settingsOpen) panel.current?.focus();
  }, [settingsOpen]);

  function closeSettings() {
    setSettingsOpen(false);
    settingsTrigger.current?.focus();
    settingsTrigger.current = null;
  }

  function saveChoice(choice: AnalyticsConsent) {
    const analyticsWindow = window as AnalyticsWindow;
    const secure = window.location.protocol === "https:" ? "; Secure" : "";
    analyticsWindow[disableKey] = choice !== "accepted" || !!analyticsWindow.__tomatoPrivate;
    document.cookie = `${analyticsConsentCookie}=${choice}; Max-Age=${preferenceMaxAge}; Path=/; SameSite=Lax${secure}`;
    if (choice === "rejected") removeAnalyticsCookies();

    setConsent(choice);
    closeSettings();
  }

  return (
    <SettingsContext.Provider value={(trigger) => {
      settingsTrigger.current = trigger;
      setSettingsOpen(true);
    }}>
      {children}
      {consent === "accepted" && !privatePage && (
        <>
          <LiveTracker />
          <Script id="google-analytics" strategy="lazyOnload">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${analyticsMeasurementId}', {
                allow_google_signals: false,
                allow_ad_personalization_signals: false
              });
            `}
          </Script>
          <Script src={`https://www.googletagmanager.com/gtag/js?id=${analyticsMeasurementId}`} strategy="lazyOnload" />
        </>
      )}
      {!privatePage && (consent === null || settingsOpen) && (
        <section
          ref={panel}
          tabIndex={-1}
          aria-labelledby="cookie-preferences-title"
          className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[55] mx-auto max-w-md rounded-2xl border border-zinc-200 bg-white p-4 text-zinc-950 shadow-xl shadow-black/15 sm:inset-x-auto sm:left-6 sm:right-auto sm:mx-0 sm:p-5 dark:border-white/10 dark:bg-zinc-900 dark:text-zinc-100"
        >
          <div className="flex items-center justify-between gap-3">
            <h2 id="cookie-preferences-title" className="font-semibold">Cookie preferences</h2>
            {settingsOpen && consent && (
              <button type="button" onClick={closeSettings} className="text-sm text-zinc-600 underline dark:text-zinc-300">
                Close
              </button>
            )}
          </div>
          <p className="mt-1 text-sm leading-relaxed text-zinc-600 dark:text-zinc-300">
            We use optional analytics to understand how the site is used. You can reject it and still use all site features.{" "}
            <Link href="/privacy#cookies-and-analytics" className="font-medium underline underline-offset-2">Privacy policy</Link>
          </p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button type="button" onClick={() => saveChoice("rejected")} className="min-h-11 rounded-xl border border-zinc-300 px-2 text-sm font-semibold transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-white/10">
              Reject optional
            </button>
            <button type="button" onClick={() => saveChoice("accepted")} className="min-h-11 rounded-xl border border-zinc-300 px-2 text-sm font-semibold transition-colors hover:bg-zinc-100 dark:border-zinc-600 dark:hover:bg-white/10">
              Accept optional
            </button>
          </div>
        </section>
      )}
    </SettingsContext.Provider>
  );
}

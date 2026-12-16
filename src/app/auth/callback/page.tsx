"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "@/components/PageTransitionLink";
import { useSearchParams } from "next/navigation";
import { usePageRouter } from "@/components/PageTransition";
import { supabase } from "@/lib/supabase";
import { friendlyAuthError } from "@/lib/auth-errors";
import { safeRedirectPath } from "@/lib/security/redirect";

/** How long to wait for the emailed link to be turned into a session before saying so. */
const WAIT_MS = 10_000;

/** The link's problem, if the address carries one (expired or already used links come back as #error=... or ?error=...). */
function problemInAddress(): string | null {
  if (typeof window === "undefined") return null;
  const params = new URLSearchParams(window.location.hash.replace(/^#/, ""));
  const query = new URLSearchParams(window.location.search);
  const description = params.get("error_description") || query.get("error_description");
  const code = params.get("error_code") || query.get("error_code") || params.get("error") || query.get("error");
  if (!description && !code) return null;
  return friendlyAuthError(`${(description || "").replace(/\+/g, " ")} ${code || ""}`, "That link could not be used.");
}

function Callback() {
  const router = usePageRouter();
  const searchParams = useSearchParams();
  const [problem, setProblem] = useState<string | null>(null);

  useEffect(() => {
    const found = problemInAddress();
    if (found) { setProblem(found); return; }

    const target = safeRedirectPath(searchParams.get("redirect"), "/");
    let done = false;
    const finish = () => { if (!done) { done = true; router.replace(target); } };

    // The session may already have been read from the link before this page started listening, so ask for it directly
    // as well as listening for it (listening alone could wait forever).
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session?.user && (event === "SIGNED_IN" || event === "INITIAL_SESSION" || event === "TOKEN_REFRESHED")) finish();
    });
    void supabase.auth.getSession().then(({ data }) => { if (data.session) finish(); }).catch(() => {});
    const timer = setTimeout(() => {
      if (!done) setProblem("We could not finish signing you in from that link. It may have expired or been used already. Please sign in, or request a new link.");
    }, WAIT_MS);

    return () => { subscription.unsubscribe(); clearTimeout(timer); };
  }, [router, searchParams]);

  if (problem) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div role="alert" className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-xl dark:border-red-900/50 dark:bg-gray-800">
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">We could not sign you in</h1>
          <p className="mt-3 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{problem}</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/login" className="rounded-full bg-red-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-red-700">Go to sign in</Link>
            <Link href="/forgot-password" className="rounded-full border border-gray-300 px-5 py-2.5 text-sm font-semibold text-gray-800 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-100 dark:hover:bg-gray-700">Reset password</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4" role="status">
      <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-purple-500"></div>
      <p className="text-sm text-gray-600 dark:text-gray-300">Signing you in…</p>
    </div>
  );
}

export default function AuthCallbackPage() {
  return (
    <Suspense fallback={null}>
      <Callback />
    </Suspense>
  );
}

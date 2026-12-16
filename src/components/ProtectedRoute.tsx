"use client";

import { useEffect } from "react";
import { usePageRouter } from "@/components/PageTransition";
import { getCurrentUser } from "@/lib/supabase";

export default function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const router = usePageRouter();

  useEffect(() => {
    const checkAuth = async () => {
      const user = await getCurrentUser();
      if (!user) {
        router.push(`/login?redirect=${encodeURIComponent(window.location.pathname)}`);
      }
    };
    checkAuth();
  }, [router]);

  return <>{children}</>;
}
"use client";

import { useEffect, useRef, useState } from "react";

/** Text state that survives a trip to the sign-in page and back (kept in this browser tab only). */
export function useDraft(key: string, initial = "") {
  const [value, setValue] = useState(initial);
  const restored = useRef(false);
  useEffect(() => {
    try { const saved = sessionStorage.getItem(key); if (saved) setValue(saved); } catch { /* storage blocked: start empty */ }
    restored.current = true;
  }, [key]);
  useEffect(() => {
    if (!restored.current) return;
    const timer = setTimeout(() => {
      try { if (value) sessionStorage.setItem(key, value); else sessionStorage.removeItem(key); } catch { /* full or blocked: the text still works */ }
    }, 400);
    return () => clearTimeout(timer);
  }, [key, value]);
  return [value, setValue] as const;
}

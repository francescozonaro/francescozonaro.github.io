import { useEffect, useState } from "react";

const SKELETON_MIN_MS = 600;

// `loading`, but each load keeps its skeleton up for at least SKELETON_MIN_MS,
// so fast loads don't blink it. `held` is switched on in the same render in
// which `loading` starts and ends, so the skeleton is never swapped out for an
// in-between frame.
export function useHeldLoading(loading) {
  const [held, setHeld] = useState(loading);
  const [wasLoading, setWasLoading] = useState(loading);

  if (loading !== wasLoading) {
    setWasLoading(loading);
    if (loading) setHeld(true);
  }

  useEffect(() => {
    if (!held) return;
    const timer = setTimeout(() => setHeld(false), SKELETON_MIN_MS);
    return () => clearTimeout(timer);
  }, [held]);

  return loading || held;
}

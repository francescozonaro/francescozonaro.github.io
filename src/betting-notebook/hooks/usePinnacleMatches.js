import { useEffect, useState } from "react";
import { fetchPinnacleOdds } from "../api/pinnacleApi";

// Loaded once per page load: odds refresh only when the page is refreshed.
export function usePinnacleMatches() {
  const [state, setState] = useState({
    leagues: [],
    loading: true,
    failed: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    fetchPinnacleOdds(controller.signal)
      .then((data) =>
        setState({ leagues: data.leagues, loading: false, failed: false }),
      )
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error(err);
        setState({ leagues: [], loading: false, failed: true });
      });
    return () => controller.abort();
  }, []);

  return state;
}

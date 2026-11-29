import { useEffect, useState } from "react";
import { fetchPinnacleOdds } from "../api/pinnacleApi";

// Loaded once per page load: odds refresh only when the page is refreshed.
export function usePinnacleMatches() {
  const [state, setState] = useState({
    leagues: [],
    failedLeagues: [],
    loading: true,
    failed: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    fetchPinnacleOdds(controller.signal)
      .then((data) =>
        setState({
          leagues: data.leagues,
          // an older deployed Worker doesn't send this field yet
          failedLeagues: data.failedLeagues ?? [],
          loading: false,
          failed: false,
        }),
      )
      .catch((err) => {
        if (controller.signal.aborted) return;
        console.error(err);
        setState({ leagues: [], failedLeagues: [], loading: false, failed: true });
      });
    return () => controller.abort();
  }, []);

  return state;
}

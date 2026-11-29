import { useEffect, useState } from "react";
import { fetchPinnacleOdds } from "../api/pinnacleApi";
import { loadWithRetries } from "../api/loadWithRetries";

// Pinnacle sometimes refuses a call for a few seconds. When the Worker reports
// failed leagues we ask again 10 s later (at most twice): its cache already
// holds the leagues that worked, so only the failed ones are fetched again.
// Otherwise odds refresh only when the page is refreshed.
export function usePinnacleMatches() {
  const [state, setState] = useState({
    leagues: [],
    failedLeagues: [],
    loading: true,
    failed: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    const cancel = loadWithRetries({
      fetchData: () => fetchPinnacleOdds(controller.signal),
      // an older deployed Worker doesn't send failedLeagues yet
      isClean: (data) => (data.failedLeagues ?? []).length === 0,
      onData: (data) =>
        setState({
          leagues: data.leagues,
          failedLeagues: data.failedLeagues ?? [],
          loading: false,
          failed: false,
        }),
      onError: (err) => {
        console.error(err);
        setState({ leagues: [], failedLeagues: [], loading: false, failed: true });
      },
    });
    return () => {
      controller.abort();
      cancel();
    };
  }, []);

  return state;
}

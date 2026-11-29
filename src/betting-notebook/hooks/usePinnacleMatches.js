import { useEffect, useState } from "react";
import { fetchPinnacleOdds } from "../api/pinnacleApi";

// Pinnacle sometimes refuses a call for a few seconds. When the Worker reports
// failed leagues we ask again after RETRY_DELAY_MS (at most MAX_RETRIES times):
// the Worker's cache already holds the leagues that worked, so only the failed
// ones are fetched again.
const RETRY_DELAY_MS = 10000;
const MAX_RETRIES = 2;

// Loaded on page load (plus the retries above): odds otherwise refresh only
// when the page is refreshed.
export function usePinnacleMatches() {
  const [state, setState] = useState({
    leagues: [],
    failedLeagues: [],
    loading: true,
    failed: false,
  });

  useEffect(() => {
    const controller = new AbortController();
    let timer;

    function load(retriesLeft) {
      fetchPinnacleOdds(controller.signal)
        .then((data) => {
          // an older deployed Worker doesn't send failedLeagues yet
          const failedLeagues = data.failedLeagues ?? [];
          setState({
            leagues: data.leagues,
            failedLeagues,
            loading: false,
            failed: false,
          });
          if (failedLeagues.length > 0 && retriesLeft > 0) {
            timer = setTimeout(() => load(retriesLeft - 1), RETRY_DELAY_MS);
          }
        })
        .catch((err) => {
          if (controller.signal.aborted) return;
          console.error(err);
          // a failed retry keeps what the first answer already showed
          if (retriesLeft === MAX_RETRIES) {
            setState({
              leagues: [],
              failedLeagues: [],
              loading: false,
              failed: true,
            });
          }
        });
    }

    load(MAX_RETRIES);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, []);

  return state;
}

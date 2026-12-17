import { useState, useRef, useEffect } from "react";
import { fetchMatchDetails } from "../api/footballApi";
import { extractGoalEvents, isDetailsComplete } from "../utils/goalEvents";
import { extractMatchSummary } from "../utils/matchInsights";
import { afterDetails, detailsKey, shouldFetchDetails } from "../utils/detailsPolicy";
import {
  getCachedDetails,
  setCachedDetails,
  pruneOldCacheDays,
} from "../utils/detailsCache";

const hasStarted = (match) => match.finished || !!match.liveTimeShort;

export function useMatchDetails(matches, dateStr) {
  const [detailsMap, setDetailsMap] = useState({});
  const [summaryMap, setSummaryMap] = useState({});
  const doneRef = useRef(new Set());
  const lastFetchRef = useRef(new Map()); // match id -> { at, key } of its last request
  const matchesBeingFetchedRef = useRef(new Set());
  const hydratedMatchesRef = useRef(new Set());

  useEffect(() => {
    pruneOldCacheDays();
  }, []);

  useEffect(() => {
    matches.forEach((match) => {
      if (hydratedMatchesRef.current.has(match.id)) return;
      hydratedMatchesRef.current.add(match.id);

      const cached = getCachedDetails(dateStr, match.id);
      if (!cached) return;

      setDetailsMap((prev) => ({ ...prev, [match.id]: cached.goals }));
      setSummaryMap((prev) => ({ ...prev, [match.id]: cached.summary }));
      // Only complete data of a finished match is ever persisted.
      doneRef.current.add(match.id);
    });
  }, [matches, dateStr]);

  useEffect(() => {
    matches.forEach((match) => {
      const totalGoals = match.home.score + match.away.score;
      const key = detailsKey(match);
      const now = Date.now();
      const wanted = shouldFetchDetails({
        started: hasStarted(match),
        beingFetched: matchesBeingFetchedRef.current.has(match.id),
        done: doneRef.current.has(match.id),
        finished: match.finished,
        last: lastFetchRef.current.get(match.id),
        now,
        key,
      });
      if (!wanted) return;

      matchesBeingFetchedRef.current.add(match.id);
      lastFetchRef.current.set(match.id, { at: now, key });

      fetchMatchDetails(match.id)
        .then((data) => {
          const goals = extractGoalEvents(data, match.home.id);
          const summary = extractMatchSummary(data, match.home.id);
          setDetailsMap((prev) => ({ ...prev, [match.id]: goals }));
          setSummaryMap((prev) => ({ ...prev, [match.id]: summary }));

          const complete = isDetailsComplete(
            goals,
            totalGoals,
            !!data.shots,
          );
          const { done, persist } = afterDetails({
            complete,
            finished: match.finished,
          });
          if (done) doneRef.current.add(match.id);
          if (persist) {
            setCachedDetails(dateStr, match.id, {
              goals,
              summary,
              totalGoals,
              isComplete: complete,
            });
          }
        })
        .catch((err) => {
          console.error(err);
          // A failed request must not block the next try.
          lastFetchRef.current.delete(match.id);
          // Count the match as answered so its card stops loading.
          setDetailsMap((prev) => ({
            ...prev,
            [match.id]: prev[match.id] ?? [],
          }));
        })
        .finally(() => {
          matchesBeingFetchedRef.current.delete(match.id);
        });
    });
  }, [matches, dateStr]);

  // Matches that have started are looked up; the cards load until each has an answer.
  const loading = matches.some((m) => hasStarted(m) && !(m.id in detailsMap));

  return { detailsMap, summaryMap, loading };
}

import { useState, useRef, useEffect } from "react";
import { fetchMatchDetails } from "../api/fotmobApi";
import { extractGoalEvents, isDetailsComplete } from "../utils/goalEvents";
import { afterDetails, shouldFetchDetails } from "../utils/detailsPolicy";
import {
  getCachedDetails,
  setCachedDetails,
  pruneOldCacheDays,
} from "../utils/detailsCache";

export function useMatchDetails(matches, dateStr) {
  const [detailsMap, setDetailsMap] = useState({});
  const lastScoreRef = useRef({});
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
      if (cached.isComplete) {
        lastScoreRef.current[match.id] = cached.totalGoals;
      }
    });
  }, [matches, dateStr]);

  useEffect(() => {
    matches.forEach((match) => {
      const totalGoals = match.home.score + match.away.score;
      const wanted = shouldFetchDetails({
        totalGoals,
        beingFetched: matchesBeingFetchedRef.current.has(match.id),
        lastScore: lastScoreRef.current[match.id],
      });
      if (!wanted) return;

      matchesBeingFetchedRef.current.add(match.id);

      fetchMatchDetails(match.id)
        .then((data) => {
          const goals = extractGoalEvents(data);
          setDetailsMap((prev) => ({ ...prev, [match.id]: goals }));

          const complete = isDetailsComplete(
            goals,
            totalGoals,
            data?.general?.coverageLevel,
          );
          const { rememberScore, persist } = afterDetails({
            complete,
            finished: match.finished,
          });
          if (rememberScore) lastScoreRef.current[match.id] = totalGoals;
          if (persist) {
            setCachedDetails(dateStr, match.id, {
              goals,
              totalGoals,
              isComplete: complete,
            });
          }
        })
        .catch((err) => {
          console.error(err);
        })
        .finally(() => {
          matchesBeingFetchedRef.current.delete(match.id);
        });
    });
  }, [matches, dateStr]);

  return detailsMap;
}

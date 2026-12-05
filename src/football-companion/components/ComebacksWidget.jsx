import { useMemo, useState } from "react";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";
import { CollapsibleCard } from "../../components/CollapsibleCard";
import { Skeleton } from "../../components/Skeleton";
import { CountBadge } from "../../components/CountBadge";
import { EmptyState } from "../../components/EmptyState";
import { MomentumChart } from "./MomentumChart";
import { findComeback } from "../utils/matchInsights";

const arrowClass =
  "p-1 rounded text-primary/60 hover:text-primary hover:bg-background-darker transition-colors border border-background-dark/60 bg-background-dark/50 cursor-pointer disabled:opacity-30 disabled:cursor-default";

export function ComebacksWidget({
  matches = [],
  matchDetailsMap = {},
  summaryMap = {},
  loading = false,
}) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [index, setIndex] = useState(0);

  const comebacks = useMemo(() => {
    const list = [];

    matches.forEach((m) => {
      const goals = matchDetailsMap[m.id];
      const momentum = summaryMap[m.id]?.momentum;
      const comeback = findComeback(m, goals);
      if (!comeback || !(momentum?.length > 1)) return;
      list.push({ match: m, goals, momentum, ...comeback });
    });

    return list.sort((a, b) => b.deficit - a.deficit);
  }, [matches, matchDetailsMap, summaryMap]);

  // The list changes with the date and search, so keep the index inside it.
  const current = Math.min(index, comebacks.length - 1);
  const shown = comebacks[current];

  return (
    <CollapsibleCard
      title="Remuntadas"
      badge={<CountBadge count={comebacks.length} />}
      actions={
        comebacks.length > 1 && (
          <>
            <button
              onClick={() => setIndex(current - 1)}
              disabled={current === 0}
              aria-label="Previous comeback"
              className={arrowClass}
            >
              <HiChevronLeft className="h-4 w-4" />
            </button>
            <span className="text-[11px] font-mono text-primary/60">
              {current + 1}/{comebacks.length}
            </span>
            <button
              onClick={() => setIndex(current + 1)}
              disabled={current === comebacks.length - 1}
              aria-label="Next comeback"
              className={arrowClass}
            >
              <HiChevronRight className="h-4 w-4" />
            </button>
          </>
        )
      }
      isCollapsed={isCollapsed}
      onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
    >
      {loading ? (
        <div className="p-3 space-y-2">
          <Skeleton className="h-3 w-3/5" />
          <Skeleton className="h-2.5 w-1/4" />
          <Skeleton className="w-full aspect-[300/110] mt-1.5" />
        </div>
      ) : shown ? (
        <div className="p-3">
          <div className="flex items-baseline flex-wrap gap-x-1.5 text-[11px]">
            <span className="font-semibold text-primary">
              {shown.match.home.name} {shown.match.home.score}–
              {shown.match.away.score} {shown.match.away.name}
            </span>
            <span className="text-secondary font-mono text-[10px] font-bold">
              (
              {shown.winnerIsHome
                ? shown.match.home.name
                : shown.match.away.name}{" "}
              from {shown.deficit} down)
            </span>
          </div>
          <p className="text-[10px] text-primary/50 truncate">
            {shown.match.leagueName}
          </p>
          <MomentumChart values={shown.momentum} goals={shown.goals} />
        </div>
      ) : (
        <EmptyState
          title="No remuntadas found for this date"
          hint="Wins after trailing by two or more show up here with the match momentum"
        />
      )}
    </CollapsibleCard>
  );
}

import { useMemo, useState } from "react";
import { CollapsibleCard } from "../../components/CollapsibleCard";
import { Skeleton } from "../../components/Skeleton";
import { CountBadge } from "../../components/CountBadge";
import { EmptyState } from "../../components/EmptyState";
import { clockGoals, dialLayout, edgeFraction, goalFraction, hotMinute, minuteEdge } from "../utils/goalClock";

// A dial for the whole day, clockwise from the top: the first half's 45
// minutes, a shaded stretch of its own for 45+1, 45+2..., the second half's 45
// minutes, then the 90+ stretch. Every slot is as wide as a minute, and goals
// stack outward from the ring, so a tall spoke is a slot the goals piled into.
const HALF = 64; // viewBox is -64..64 on both axes
const RING = 36;
const ROW_STEP = 2.4;
const DOT = 1;
const HIT = 2;
const TICKS = [
  [0, "KO"],
  [15, "15′"],
  [30, "30′"],
  [45, "45′"],
  [60, "60′"],
  [75, "75′"],
  [90, "90′"],
];

const point = (fraction, r) => [r * Math.sin(fraction * 2 * Math.PI), -r * Math.cos(fraction * 2 * Math.PI)];

// A piece of the ring between two edges, as an SVG arc.
function arc(layout, from, to) {
  const [x1, y1] = point(edgeFraction(from, layout), RING);
  const [x2, y2] = point(edgeFraction(to, layout), RING);
  return `M${x1},${y1} A${RING},${RING} 0 0 1 ${x2},${y2}`;
}

function Tooltip({ goal, layout }) {
  const [x, y] = point(goalFraction(goal, layout), RING + (goal.row + 1) * ROW_STEP);
  const left = ((x + HALF) / (2 * HALF)) * 100;
  const top = ((y + HALF) / (2 * HALF)) * 100;
  return (
    <div
      role="tooltip"
      className="absolute z-10 pointer-events-none w-max max-w-[220px] rounded-md border border-primary/15 bg-background-dark px-2 py-1.5 text-[10px] leading-snug shadow-lg"
      style={{
        left: `${left}%`,
        top: `${top}%`,
        transform: `translate(${left > 65 ? "-100%" : left < 35 ? "0%" : "-50%"}, ${top < 30 ? "12px" : "calc(-100% - 12px)"})`,
      }}
    >
      <p className="font-semibold text-primary text-[11px]">{goal.scorer ?? "Unknown scorer"}</p>
      <p className="text-primary/55">{goal.match}</p>
      <p className="mt-1 text-primary font-mono">
        {goal.label}′{goal.isOwnGoal ? " · own goal" : ""}
      </p>
    </div>
  );
}

export function GoalClockWidget({ matches = [], detailsMap = {}, loading = false }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [hovered, setHovered] = useState(null);

  const goals = useMemo(() => clockGoals(matches, detailsMap), [matches, detailsMap]);
  const layout = dialLayout(goals);
  const hot = hotMinute(goals);
  const stoppage = goals.filter((g) => g.added > 0).length;
  const summary = [
    `${goals.length} goals`,
    `${stoppage} in stoppage time`,
    hot ? `hot minute ${hot.label}′ (${hot.count} goals)` : "no minute with two goals",
  ].join(" · ");

  const firstStoppage = [45, 45 + layout.first];
  const secondStoppage = [90 + layout.first, 90 + layout.first + layout.second];
  const mid = (from, to) => edgeFraction((from + to) / 2, layout);

  return (
    <CollapsibleCard
      title="Goal clock"
      badge={<CountBadge count={goals.length} />}
      isCollapsed={isCollapsed}
      onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
    >
      {loading ? (
        <div className="p-3">
          <Skeleton className="w-full aspect-square" />
        </div>
      ) : goals.length === 0 ? (
        <EmptyState
          title="No goals for this date"
          hint="Every goal of the day lands on a dial of minutes, stoppage time included"
        />
      ) : (
        <div className="p-3">
          <div className="relative mx-auto max-w-[380px]" onMouseLeave={() => setHovered(null)}>
            <svg viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`} className="w-full" role="img" aria-label={summary}>
              {/* The two halves as a hairline ring, the stoppage stretches as shaded bands on it. */}
              <path d={arc(layout, 0, 45)} className="fill-none stroke-primary/30" strokeWidth="0.2" />
              <path d={arc(layout, 45 + layout.first, 90 + layout.first)} className="fill-none stroke-primary/30" strokeWidth="0.2" />
              {[firstStoppage, secondStoppage].map(([from, to], i) => (
                <g key={i}>
                  <path d={arc(layout, from, to)} className="fill-none stroke-secondary/20" strokeWidth="3" />
                  <text
                    x={point(mid(from, to), RING - 11)[0]}
                    y={point(mid(from, to), RING - 11)[1]}
                    textAnchor="middle"
                    dominantBaseline="middle"
                    fontSize="3"
                    className="fill-secondary/70 font-mono"
                  >
                    {i === 0 ? "45+" : "90+"}
                  </text>
                </g>
              ))}
              {TICKS.map(([minute, text]) => {
                const edge = minuteEdge(minute, layout);
                const f = edgeFraction(edge, layout);
                const long = minute === 0 || minute === 45 || minute === 90;
                const [x1, y1] = point(f, RING - (long ? 3 : 1.5));
                const [x2, y2] = point(f, RING);
                const [lx, ly] = point(f, RING - 6);
                return (
                  <g key={minute}>
                    <line x1={x1} y1={y1} x2={x2} y2={y2} className="stroke-primary/40" strokeWidth="0.2" />
                    <text
                      x={lx}
                      y={ly}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize="3"
                      className="fill-primary/40 font-mono"
                    >
                      {text}
                    </text>
                  </g>
                );
              })}
              {hot && (
                <line
                  x1={point(goalFraction(hot, layout), RING)[0]}
                  y1={point(goalFraction(hot, layout), RING)[1]}
                  x2={point(goalFraction(hot, layout), RING + hot.count * ROW_STEP + 1)[0]}
                  y2={point(goalFraction(hot, layout), RING + hot.count * ROW_STEP + 1)[1]}
                  className="stroke-secondary/40"
                  strokeWidth="0.2"
                />
              )}
              <text textAnchor="middle" y="1" fontSize="11" className="fill-primary font-mono">
                {goals.length}
              </text>
              <text textAnchor="middle" y="6" fontSize="3" className="fill-primary/45 font-mono">
                goals
              </text>
              {goals.map((g, i) => {
                const [cx, cy] = point(goalFraction(g, layout), RING + (g.row + 1) * ROW_STEP);
                return (
                  <g key={i} onMouseEnter={() => setHovered(g)} onClick={() => setHovered(g)}>
                    <circle
                      cx={cx}
                      cy={cy}
                      r={DOT}
                      strokeWidth="0.15"
                      className={g.isOwnGoal ? "fill-none stroke-secondary" : "fill-secondary stroke-background-dark"}
                    />
                    <circle cx={cx} cy={cy} r={HIT} fill="transparent" />
                  </g>
                );
              })}
            </svg>
            {hovered && <Tooltip goal={hovered} layout={layout} />}
          </div>
          <p className="mt-1.5 font-mono text-[10px] text-primary/50">{summary}</p>
        </div>
      )}
    </CollapsibleCard>
  );
}

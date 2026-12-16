import { useMemo, useState } from "react";
import { CollapsibleCard } from "../../components/CollapsibleCard";
import { Skeleton } from "../../components/Skeleton";
import { CountBadge } from "../../components/CountBadge";
import { EmptyState } from "../../components/EmptyState";
import { describeShot, longestGoal, summarizeShots } from "../utils/shotMap";

// Attacking half of the pitch seen from above, goal at the top. Shot x/y are
// metres on a 105 x 68 pitch with the attacked goal at x=105 for both teams,
// so the SVG is (y, 105 - x). Penalty box 16.5 x 40.32, six-yard box 5.5 x
// 18.32, penalty spot 11m, arcs radius 9.15m, halfway line at x=52.5.
const VIEW = { x: -1, y: -2, w: 70, h: 56 };
const Pitch = () => (
  <g className="stroke-primary/20 fill-none" strokeWidth="0.1">
    <rect x="0" y="0" width="68" height="52.5" />
    <rect x="13.84" y="0" width="40.32" height="16.5" />
    <rect x="24.84" y="0" width="18.32" height="5.5" />
    <rect x="30.34" y="-1.2" width="7.32" height="1.2" />
    <path d="M26.69,16.5 A9.15,9.15 0 0 0 41.31,16.5" />
    <path d="M24.85,52.5 A9.15,9.15 0 0 1 43.15,52.5" />
    <circle cx="34" cy="11" r="0.2" className="fill-primary/20" />
  </g>
);

// Translucent fills with a hairline ring: where shots pile up the overlap
// builds darker instead of turning into one solid blob. Goals are solid, on top.
const dotClass = {
  off: "fill-none stroke-primary/35",
  saved: "fill-primary/15 stroke-primary/45",
  goal: "fill-secondary stroke-background-dark",
};
const radius = (xg) => 0.45 + xg * 1.4;
const HIT_RADIUS = 1.5; // a small dot is hard to hover: its target is never smaller

function Tooltip({ shot }) {
  const cx = shot.y;
  const cy = 105 - shot.x;
  const d = describeShot(shot);
  // Opens above the dot, or below near the goal line, and leans inward near the sides.
  const left = ((cx - VIEW.x) / VIEW.w) * 100;
  const top = ((cy - VIEW.y) / VIEW.h) * 100;
  const shiftX = left > 65 ? "-100%" : left < 35 ? "0%" : "-50%";
  const shiftY = top < 30 ? "12px" : "calc(-100% - 12px)";
  return (
    <div
      role="tooltip"
      className="absolute z-10 pointer-events-none w-max max-w-[220px] rounded-md border border-primary/15 bg-background-dark px-2 py-1.5 text-[10px] leading-snug shadow-lg"
      style={{ left: `${left}%`, top: `${top}%`, transform: `translate(${shiftX}, ${shiftY})` }}
    >
      <p className="font-semibold text-primary text-[11px]">{d.title}</p>
      <p className="text-primary/55">{d.match}</p>
      <p className="mt-1 text-primary font-mono">{d.result}</p>
      <p className="text-primary font-mono">{d.xg}</p>
      {d.how && <p className="text-primary/55">{d.how}</p>}
    </div>
  );
}

export function ShotMapWidget({ matches = [], summaryMap = {}, loading = false }) {
  const [isCollapsed, setIsCollapsed] = useState(false);
  const [hovered, setHovered] = useState(null);
  const [view, setView] = useState("dots"); // "dots": every shot, "rays": goals as lines to the goal

  // Every shot of the day, each with its match; leagues without a shotmap add none.
  const { shots, matchCount } = useMemo(() => {
    const all = [];
    let count = 0;
    matches.forEach((m) => {
      const list = summaryMap[m.id]?.shots;
      if (!list?.length) return;
      count += 1;
      const matchLabel = `${m.home.name} ${m.home.score}–${m.away.score} ${m.away.name}`;
      list.forEach((s) => all.push({ ...s, matchLabel }));
    });
    return { shots: all, matchCount: count };
  }, [matches, summaryMap]);

  const stats = summarizeShots(shots);
  const longest = longestGoal(shots);
  const summaryText = `${stats.total} shots · ${stats.onTarget} on target · ${stats.goals} goals · ${stats.xg.toFixed(1)} xG`;

  return (
    <CollapsibleCard
      title="Shot map"
      badge={<CountBadge count={matchCount} />}
      isCollapsed={isCollapsed}
      onToggleCollapse={() => setIsCollapsed(!isCollapsed)}
    >
      {loading ? (
        <div className="p-3 space-y-2">
          <Skeleton className="h-3 w-2/5" />
          <Skeleton className="w-full aspect-[70/54] mt-1.5" />
        </div>
      ) : matchCount === 0 ? (
        <EmptyState
          title="No shots for this date"
          hint="Every shot of the day's matches shows up here, where leagues have shot data"
        />
      ) : (
        <div className="p-3">
          <div className="relative" onMouseLeave={() => setHovered(null)}>
            <svg
              viewBox={`${VIEW.x} ${VIEW.y} ${VIEW.w} ${VIEW.h}`}
              className="w-full"
              role="img"
              aria-label={summaryText}
            >
              <Pitch />
              {/* Rays: each goal as a line from where it was shot to the middle of the goal. */}
              {view === "rays" &&
                shots
                  .filter((s) => s.result === "goal")
                  .map((s, i) => (
                    <line
                      key={`ray-${i}`}
                      x1={s.y}
                      y1={105 - s.x}
                      x2="34"
                      y2="0"
                      strokeLinecap="round"
                      strokeWidth={s === longest.shot ? 0.4 : 0.2}
                      className={s === longest.shot ? "stroke-secondary" : "stroke-secondary/45"}
                    />
                  ))}
              {/* Goals last, so they stay on top of the misses. */}
              {(view === "rays" ? ["goal"] : ["off", "saved", "goal"]).flatMap((result) =>
                shots
                  .filter((s) => s.result === result)
                  .map((s, i) => (
                    <g
                      key={`${result}-${i}`}
                      onMouseEnter={() => setHovered(s)}
                      onClick={() => setHovered(s)}
                    >
                      <circle
                        cx={s.y}
                        cy={105 - s.x}
                        r={radius(s.xg)}
                        strokeWidth={result === "goal" ? 0.15 : 0.1}
                        className={dotClass[result]}
                      />
                      <circle
                        cx={s.y}
                        cy={105 - s.x}
                        r={Math.max(radius(s.xg), HIT_RADIUS)}
                        fill="transparent"
                      />
                    </g>
                  )),
              )}
            </svg>
            {hovered && <Tooltip shot={hovered} />}
          </div>
          <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[10px] text-primary/50">
            <span className="font-mono">
              {summaryText}
              {view === "rays" && longest && ` · longest ${longest.shot.who ?? "goal"}, ${longest.metres.toFixed(0)} m`}
            </span>
            <span className="flex items-center gap-3">
              {["dots", "rays"].map((mode) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setView(mode)}
                  aria-pressed={view === mode}
                  className={view === mode ? "text-primary" : "text-primary/40 hover:text-primary/70"}
                >
                  {mode}
                </button>
              ))}
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full bg-secondary" />
                goal
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full border border-primary/45 bg-primary/15" />
                saved
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full border border-primary/35" />
                off target
              </span>
              <span>size = xG</span>
            </span>
          </div>
        </div>
      )}
    </CollapsibleCard>
  );
}

// EXPERIMENT: eccentric widgets on the page's real data (matches + detailsMap + summaryMap).
// To remove: delete this folder and the Goalmouth / Experiments lines in FootballCompanion.jsx.
// Own goals never count here: they are left out of every goal list.
import { useMemo, useState } from "react";
import { CollapsibleCard } from "../../components/CollapsibleCard";
import { CountBadge } from "../../components/CountBadge";
import { EmptyState } from "../../components/EmptyState";
import { Skeleton } from "../../components/Skeleton";

const mono = "font-mono text-[10px] text-primary/50";
const label = (m) => `${m.home.name} ${m.home.score}–${m.away.score} ${m.away.name}`;

// The day's real goals (own goals out), each with the match it came in.
function dayGoals(matches, detailsMap) {
  return matches.flatMap((m) =>
    (detailsMap[m.id] ?? []).filter((g) => !g.isOwnGoal).map((g) => ({ ...g, match: label(m) })),
  );
}

function Card({ title, count, summary, loading, empty, hint, children }) {
  const [collapsed, setCollapsed] = useState(false);
  return (
    <CollapsibleCard
      title={title}
      badge={<CountBadge count={count} />}
      isCollapsed={collapsed}
      onToggleCollapse={() => setCollapsed(!collapsed)}
    >
      {loading ? (
        <div className="p-3">
          <Skeleton className="w-full aspect-[4/3]" />
        </div>
      ) : empty ? (
        <EmptyState title="Nothing for this date" hint={hint} />
      ) : (
        <div className="p-3">
          {children}
          <p className={`mt-1.5 ${mono}`}>{summary}</p>
        </div>
      )}
    </CollapsibleCard>
  );
}

// Goalmouth: where every goal crossed the line, seen from the pitch.
const POST_L = 30.34;
const POST_R = 37.66;
const BAR = 2.44;
export function Goalmouth({ matches = [], detailsMap = {}, loading = false }) {
  const goals = useMemo(
    () => dayGoals(matches, detailsMap).filter((g) => g.crossY != null && g.crossZ != null),
    [matches, detailsMap],
  );
  const toPost = (g) => Math.min(Math.abs(g.crossY - POST_L), Math.abs(g.crossY - POST_R), BAR - g.crossZ);
  const tightest = goals.reduce((a, b) => (!a || toPost(b) < toPost(a) ? b : a), null);
  const topBins = goals.filter(
    (g) => g.crossZ >= 1.7 && Math.min(Math.abs(g.crossY - POST_L), Math.abs(g.crossY - POST_R)) < 1.2,
  ).length;
  return (
    <Card
      title="Goalmouth"
      count={goals.length}
      loading={loading}
      empty={goals.length === 0}
      hint="Every goal lands in one goal frame, where it crossed the line"
      summary={tightest && `${topBins} top-bin goals · tightest ${Math.round(toPost(tightest) * 100)} cm from the frame (${tightest.scorer})`}
    >
      <svg viewBox="29 -2.8 10 3" className="w-full" role="img" aria-label="Every goal, where it crossed the goal line">
        <line x1="29" x2="39" y1="0" y2="0" className="stroke-primary/30" strokeWidth="0.03" />
        <path d={`M${POST_L},0 V${-BAR} H${POST_R} V0`} className="fill-none stroke-primary/80" strokeWidth="0.12" />
        {goals.map((g, i) => (
          <circle key={i} cx={g.crossY} cy={-g.crossZ} r="0.16" strokeWidth="0.04" className="fill-secondary/80 stroke-background-dark">
            <title>{`${g.scorer} ${g.timeStr}′ · ${g.match}`}</title>
          </circle>
        ))}
      </svg>
    </Card>
  );
}

// Sundial: each goal is a shadow, pointing at the angle it was shot from, as long as the distance.
function Sundial({ matches, detailsMap, loading }) {
  const goals = useMemo(
    () =>
      dayGoals(matches, detailsMap)
        .filter((g) => typeof g.x === "number" && typeof g.y === "number")
        .map((g) => ({ ...g, dist: Math.hypot(105 - g.x, g.y - 34), angle: Math.atan2(g.y - 34, 105 - g.x) })),
    [matches, detailsMap],
  );
  const max = Math.max(10, Math.ceil(Math.max(0, ...goals.map((g) => g.dist)) / 10) * 10);
  const R = 44;
  const farthest = goals.reduce((a, b) => (!a || b.dist > a.dist ? b : a), null);
  const mean = goals.reduce((n, g) => n + g.dist, 0) / (goals.length || 1);
  return (
    <Card
      title="Sundial"
      count={goals.length}
      loading={loading}
      empty={goals.length === 0}
      hint="Every goal casts a shadow: its angle, its distance"
      summary={farthest && `longest shadow ${farthest.dist.toFixed(1)} m (${farthest.scorer}) · mean ${mean.toFixed(1)} m`}
    >
      <svg viewBox="-50 -50 100 56" className="w-full" role="img" aria-label="Goals as shadows on a sundial">
        {[10, 20, 30, 40].filter((m) => m <= max).map((m) => (
          <g key={m}>
            <path
              d={`M${-(m / max) * R},0 A${(m / max) * R},${(m / max) * R} 0 0 1 ${(m / max) * R},0`}
              className="fill-none stroke-primary/25"
              strokeWidth="0.2"
            />
            <text x="1" y={-(m / max) * R - 0.8} fontSize="2.6" className="fill-primary/40 font-mono">
              {m}m
            </text>
          </g>
        ))}
        {goals.map((g, i) => {
          const r = (g.dist / max) * R;
          const x = r * Math.sin(g.angle);
          const y = -r * Math.cos(g.angle);
          return (
            <g key={i}>
              <line x1="0" y1="0" x2={x} y2={y} className="stroke-secondary/35" strokeWidth="0.25" />
              <circle cx={x} cy={y} r="0.8" className="fill-secondary">
                <title>{`${g.scorer} · ${g.dist.toFixed(1)} m · ${g.match}`}</title>
              </circle>
            </g>
          );
        })}
        <circle r="1.4" className="fill-primary" />
      </svg>
    </Card>
  );
}

// Seismograph: every match's momentum as one trace, the most see-sawing one lit.
function swings(values) {
  let sign = 0;
  let n = 0;
  values.forEach((v) => {
    const s = v >= 15 ? 1 : v <= -15 ? -1 : 0;
    if (s && sign && s !== sign) n++;
    if (s) sign = s;
  });
  return n;
}
function Seismograph({ matches, summaryMap, loading }) {
  const lines = useMemo(
    () =>
      matches
        .filter((m) => (summaryMap[m.id]?.momentum?.length ?? 0) > 20)
        .map((m) => ({ m, values: summaryMap[m.id].momentum, n: swings(summaryMap[m.id].momentum) })),
    [matches, summaryMap],
  );
  const wildest = lines.reduce((a, b) => (!a || b.n > a.n ? b : a), null);
  const pts = (values) => values.map((v, i) => `${i},${-v}`).join(" ");
  const style = { vectorEffect: "non-scaling-stroke" };
  return (
    <Card
      title="Seismograph"
      count={lines.length}
      loading={loading}
      empty={lines.length === 0}
      hint="Every match's momentum on one trace"
      summary={wildest && `strongest tremor: ${label(wildest.m)} (${wildest.n} swings) · up = home pressing`}
    >
      <svg viewBox="0 -100 95 200" preserveAspectRatio="none" className="w-full h-44" role="img" aria-label="Momentum of every match">
        <line x1="0" x2="95" y1="0" y2="0" className="stroke-primary/30" style={style} strokeWidth="1" />
        <line x1="45" x2="45" y1="-100" y2="100" className="stroke-primary/15" style={style} strokeWidth="1" />
        {lines.map(({ m, values }) => (
          <polyline key={m.id} points={pts(values)} className="fill-none stroke-primary/15" style={style} strokeWidth="1" />
        ))}
        {wildest && <polyline points={pts(wildest.values)} className="fill-none stroke-secondary" style={style} strokeWidth="2" />}
      </svg>
    </Card>
  );
}

export function Experiments(props) {
  return (
    <section className="mt-8">
      <p className={`mb-2 ${mono}`}>experiments</p>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
        <Sundial {...props} />
        <Seismograph {...props} />
      </div>
    </section>
  );
}

// Match momentum from PitchAPI (-100..100 by minute, positive = home on top)
// with the goals written on it.
const W = 300;
const H = 110;
const MID = H / 2;
const LABEL_HEADROOM = 28; // room above and below the bars for goal labels
const LABEL_SIZE = 5.5;
const LABEL_CHAR_W = 3.5; // generous width of one semibold label character
const LABEL_ROW_H = 7.5;
const LABEL_ROWS = 3;

// One side of the momentum as a filled area around the midline, so home (up)
// and away (down) get their own colour.
function areaPath(values, side) {
  const last = values.length - 1;
  const points = values.map((v, i) => {
    const clamped = side === "home" ? Math.max(v, 0) : Math.min(v, 0);
    const x = (i / last) * W;
    const y = MID - (clamped / 100) * (MID - LABEL_HEADROOM);
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });
  return `M0,${MID} L${points.join(" L")} L${W},${MID} Z`;
}

function surname(scorer) {
  const clean = (scorer || "Goal").replace(/\s*\(.*?\)/g, "").trim();
  return clean.split(" ").pop();
}

// Home goals are labelled from the top, away goals from the bottom. Each label
// goes on the first row where it doesn't touch the previous one, so close
// goals stack instead of overlapping, and it is kept inside the chart.
function placeLabels(goals, lastMinute) {
  const rowEnds = { home: [], away: [] };
  return goals.map((g) => {
    const text = `${surname(g.scorer)} ${g.timeStr}′`;
    const width = text.length * LABEL_CHAR_W;
    const x = Math.min(g.time / lastMinute, 1) * W;
    const left = Math.min(Math.max(x - width / 2, 0), W - width);

    const ends = rowEnds[g.isHomeGoal ? "home" : "away"];
    let row = ends.findIndex((end) => left >= end + 2);
    if (row === -1) row = Math.min(ends.length, LABEL_ROWS - 1);
    ends[row] = left + width;

    const y = g.isHomeGoal ? 8 + row * LABEL_ROW_H : H - 3 - row * LABEL_ROW_H;
    return { x, left, y, text };
  });
}

export function MomentumChart({ values, goals }) {
  const labels = placeLabels(goals, values.length - 1);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full mt-1.5" role="img">
      <path d={areaPath(values, "home")} className="fill-secondary/40" />
      <path d={areaPath(values, "away")} className="fill-primary/25" />
      <line
        x1="0"
        x2={W}
        y1={MID}
        y2={MID}
        className="stroke-primary/20"
        strokeWidth="0.5"
      />
      {labels.map((l, i) => (
        <g key={i}>
          <line
            x1={l.x}
            x2={l.x}
            y1="0"
            y2={H}
            className="stroke-primary/30"
            strokeWidth="0.5"
            strokeDasharray="2 2"
          />
          <text
            x={l.left}
            y={l.y}
            fontSize={LABEL_SIZE}
            className="fill-primary font-semibold"
          >
            {l.text}
          </text>
        </g>
      ))}
    </svg>
  );
}

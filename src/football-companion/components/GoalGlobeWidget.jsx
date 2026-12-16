import { useEffect, useMemo, useRef, useState } from "react";
import { geoDistance, geoGraticule10, geoInterpolate, geoOrthographic, geoPath } from "d3-geo";
import { feature } from "topojson-client";
import landTopology from "world-atlas/land-110m.json";
import { CollapsibleCard } from "../../components/CollapsibleCard";
import { Skeleton } from "../../components/Skeleton";
import { CountBadge } from "../../components/CountBadge";
import { EmptyState } from "../../components/EmptyState";
import { useCountryCodes } from "../hooks/useCountryCodes";
import { EARTH_CIRCUMFERENCE_KM, buildLinks, collectGoals, totalKm } from "../utils/goalLinks";

const LAND = feature(landTopology, landTopology.objects.land);
const GRATICULE = geoGraticule10();
const ARC_STEPS = 40;
const ARC_LIFT = 0.22; // how high a long arc rises above the globe, as a share of the radius
const GLOBE_SHARE = 0.84; // the globe's radius vs. the canvas, leaving room for the arcs
const SPIN_DEG_PER_FRAME = 0.12;
const HIT_PX = 10;
const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// The theme's colors are CSS variables holding "r g b"; canvas needs rgba().
function palette() {
  const style = getComputedStyle(document.documentElement);
  const rgb = (name) => style.getPropertyValue(name).trim().split(/\s+/).join(",");
  const [ink, accent] = [rgb("--color-primary"), rgb("--color-secondary")];
  return {
    ink: (a) => `rgba(${ink},${a})`,
    accent: (a) => `rgba(${accent},${a})`,
  };
}

// An arc between two countries as screen points. Points are lifted off the
// surface by pushing them away from the globe's centre, most in the middle.
// `null` marks a point on the far side, where the line is cut.
function arcPoints(link, projection, center, radius) {
  const route = geoInterpolate([link.from.lon, link.from.lat], [link.to.lon, link.to.lat]);
  const span = geoDistance([link.from.lon, link.from.lat], [link.to.lon, link.to.lat]);
  const view = projection.invert(center);
  return Array.from({ length: ARC_STEPS + 1 }, (_, i) => {
    const t = i / ARC_STEPS;
    const point = route(t);
    if (geoDistance(point, view) > Math.PI / 2) return null;
    const [x, y] = projection(point);
    const lift = 1 + ARC_LIFT * (span / Math.PI) * 4 * t * (1 - t);
    return [center[0] + (x - center[0]) * lift, center[1] + (y - center[1]) * lift, radius];
  });
}

function drawGlobe(canvas, { rotation, links, time, hover }) {
  const size = canvas.clientWidth;
  const ratio = window.devicePixelRatio || 1;
  if (canvas.width !== Math.round(size * ratio)) {
    canvas.width = Math.round(size * ratio);
    canvas.height = canvas.width;
  }
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const color = palette();
  const center = [size / 2, size / 2];
  const radius = (size / 2) * GLOBE_SHARE;
  const projection = geoOrthographic()
    .translate(center)
    .scale(radius)
    .rotate(rotation)
    .clipAngle(90);
  const path = geoPath(projection, ctx);

  ctx.lineWidth = 0.5;
  ctx.beginPath();
  path({ type: "Sphere" });
  ctx.fillStyle = color.ink(0.04);
  ctx.fill();
  ctx.strokeStyle = color.ink(0.3);
  ctx.stroke();

  ctx.beginPath();
  path(GRATICULE);
  ctx.strokeStyle = color.ink(0.07);
  ctx.stroke();

  ctx.beginPath();
  path(LAND);
  ctx.fillStyle = color.ink(0.13);
  ctx.fill();
  ctx.strokeStyle = color.ink(0.35);
  ctx.stroke();

  const view = projection.invert(center);
  const isFront = (c) => geoDistance([c.lon, c.lat], view) < Math.PI / 2;

  // Arcs: a thin glowing line, with a bright spark running origin -> league.
  links.forEach((link, index) => {
    if (link.from.code === link.to.code) return;
    const dim = hover && hover !== link.from.code && hover !== link.to.code;
    const points = arcPoints(link, projection, center, radius);
    ctx.shadowColor = color.accent(0.8);
    ctx.shadowBlur = dim ? 0 : 5;
    ctx.strokeStyle = color.accent(dim ? 0.12 : 0.55);
    ctx.lineWidth = 0.6 + Math.min(link.goals.length, 5) * 0.35;
    ctx.beginPath();
    let pen = false;
    points.forEach((p) => {
      if (!p) pen = false;
      else if (pen) ctx.lineTo(p[0], p[1]);
      else {
        ctx.moveTo(p[0], p[1]);
        pen = true;
      }
    });
    ctx.stroke();
    ctx.shadowBlur = 0;

    const spark = points[Math.floor((((time / 2500 + index * 0.37) % 1) * ARC_STEPS))];
    if (spark && !dim) {
      ctx.fillStyle = color.accent(1);
      ctx.beginPath();
      ctx.arc(spark[0], spark[1], 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  });

  // Country markers: scoring nationalities hollow, league countries solid;
  // a country whose own players scored at home pulses.
  const nodes = new Map();
  links.forEach((link) => {
    nodes.set(link.from.code, { country: link.from, home: false, ...nodes.get(link.from.code) });
    nodes.set(link.to.code, { ...nodes.get(link.to.code), country: link.to, home: true });
  });
  const pulse = (time / 1600) % 1;
  const placed = [];
  nodes.forEach(({ country, home }) => {
    if (!isFront(country)) return;
    const [x, y] = projection([country.lon, country.lat]);
    placed.push({ code: country.code, x, y });
    const dim = hover && hover !== country.code;
    ctx.beginPath();
    ctx.arc(x, y, home ? 3 : 2.2, 0, Math.PI * 2);
    if (home) {
      ctx.fillStyle = color.accent(dim ? 0.3 : 1);
      ctx.fill();
    } else {
      ctx.strokeStyle = color.accent(dim ? 0.3 : 0.9);
      ctx.lineWidth = 1;
      ctx.stroke();
    }
    if (links.some((l) => l.from.code === country.code && l.to.code === country.code)) {
      ctx.beginPath();
      ctx.arc(x, y, 3 + pulse * 9, 0, Math.PI * 2);
      ctx.strokeStyle = color.accent((1 - pulse) * 0.6);
      ctx.lineWidth = 0.8;
      ctx.stroke();
    }
  });
  return placed;
}

function Globe({ links }) {
  const canvasRef = useRef(null);
  const state = useRef({ rotation: [-10, -25], drag: null, hover: null, placed: [], links });
  const [hover, setHover] = useState(null);
  // The animation loop reads the links from the ref; start by looking at the busiest league country.
  useEffect(() => {
    state.current.links = links;
    const target = [...links].sort((a, b) => b.goals.length - a.goals.length)[0]?.to;
    if (target) state.current.rotation = [-target.lon, -Math.max(-50, Math.min(50, target.lat)) * 0.6];
  }, [links]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const still = reducedMotion();
    let frame;
    const tick = (time) => {
      const s = state.current;
      if (!s.drag && !s.hover && !still) s.rotation = [s.rotation[0] + SPIN_DEG_PER_FRAME, s.rotation[1]];
      s.placed = drawGlobe(canvas, { rotation: s.rotation, links: s.links, time: still ? 0 : time, hover: s.hover });
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    state.current.drag = { x: e.clientX, y: e.clientY };
  };
  const onPointerMove = (e) => {
    const s = state.current;
    if (s.drag) {
      const [lambda, phi] = s.rotation;
      s.rotation = [
        lambda + (e.clientX - s.drag.x) * 0.4,
        Math.max(-80, Math.min(80, phi - (e.clientY - s.drag.y) * 0.4)),
      ];
      s.drag = { x: e.clientX, y: e.clientY };
      return;
    }
    const box = e.currentTarget.getBoundingClientRect();
    const [mx, my] = [e.clientX - box.left, e.clientY - box.top];
    const near = s.placed.find((p) => Math.hypot(p.x - mx, p.y - my) < HIT_PX);
    const code = near?.code ?? null;
    s.hover = code;
    setHover(code ? { code, x: mx, y: my } : null);
  };
  const onPointerUp = () => {
    state.current.drag = null;
  };
  const onPointerLeave = () => {
    state.current.hover = null;
    setHover(null);
  };

  const touching = hover ? links.filter((l) => l.from.code === hover.code || l.to.code === hover.code) : [];

  return (
    <div className="relative">
      <canvas
        ref={canvasRef}
        className="block w-full aspect-square cursor-grab active:cursor-grabbing touch-none"
        role="img"
        aria-label="Globe linking scorers' nationalities to the countries they scored in"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onPointerLeave={onPointerLeave}
      />
      {hover && (
        <div
          role="tooltip"
          className="absolute z-10 pointer-events-none w-max max-w-[220px] rounded-md border border-primary/15 bg-background-dark px-2 py-1.5 text-[10px] leading-snug shadow-lg"
          style={{
            left: hover.x,
            top: hover.y,
            transform: `translate(${hover.x > 140 ? "calc(-100% - 10px)" : "10px"}, -50%)`,
          }}
        >
          {touching.map((link) => (
            <div key={link.key} className="[&:not(:first-child)]:mt-1.5">
              <p className="font-semibold text-primary text-[11px]">
                {link.from.name}
                {link.from.code === link.to.code ? " at home" : ` → ${link.to.name}`}
              </p>
              {link.goals.map((g, i) => (
                <p key={i} className="text-primary/60">
                  {g.scorer} <span className="text-primary/40">· {g.match}</span>
                </p>
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function GoalGlobeWidget({ matches = [], detailsMap = {}, loading = false }) {
  const [isCollapsed, setIsCollapsed] = useState(false);

  const goals = useMemo(() => collectGoals(matches, detailsMap), [matches, detailsMap]);
  const codes = useCountryCodes([
    ...goals.map((g) => g.playerId),
    ...goals.map((g) => g.leagueId),
  ]);
  const { links, unplaced } = useMemo(() => buildLinks(goals, codes, codes), [goals, codes]);

  const placed = links.reduce((n, link) => n + link.goals.length, 0);
  const km = totalKm(links);
  const countries = new Set(links.flatMap((l) => [l.from.code, l.to.code])).size;

  return (
    <CollapsibleCard
      title="Goal globe"
      badge={<CountBadge count={placed} />}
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
          hint="Each scorer's nationality is linked to the country of the league he scored in"
        />
      ) : (
        <div className="p-3">
          <Globe links={links} />
          <p className="mt-1.5 font-mono text-[10px] text-primary/50">
            {placed} goals · {countries} countries
            {unplaced > 0 && ` · ${unplaced} not placed yet`}
            {km > 0 &&
              ` · ${Math.round(km).toLocaleString("en")} km flown (${(km / EARTH_CIRCUMFERENCE_KM).toFixed(1)} laps of the Earth)`}{" "}
            · drag to spin
          </p>
        </div>
      )}
    </CollapsibleCard>
  );
}

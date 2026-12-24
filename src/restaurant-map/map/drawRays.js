import { arcBetween } from "./arc";
import { PULSE_WIDTH, pulsePosition } from "./pulse";

// Each ray is { from, to, color, tried, emphasis, phase } with screen points and
// a #rrggbb color; emphasis is "lit", "dim" or undefined. Solid when tried,
// dotted when still to try. `time` (ms) moves a soft glow along the rays; leave
// it out for a still picture.
export function drawRays(context, rays, time) {
  context.lineCap = "round";
  for (const { from, to, color, tried, emphasis, phase } of rays) {
    const { control } = arcBetween(from, to);
    // Zoomed far in a ray is huge, and dotting it would stall the page.
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    context.setLineDash(tried || length > 5000 ? [] : [0.1, 7]);
    context.beginPath();
    context.moveTo(from.x, from.y);
    context.quadraticCurveTo(control.x, control.y, to.x, to.y);

    const width = emphasis === "lit" ? 3.5 : 2.5;
    context.strokeStyle = color;
    context.lineWidth = width;
    context.globalAlpha = { lit: 0.85, dim: 0.2 }[emphasis] ?? 0.55;
    context.stroke();

    const position = time === undefined || emphasis === "dim" ? null : pulsePosition(time, phase);
    if (position === null) continue;

    // The glow is the same line again, seen through a gradient that is only
    // opaque around `position`, so dots light up one after the other. The
    // gradient reaches half a line past both ends, where the glow comes and goes.
    const dx = (to.x - from.x) / 2;
    const dy = (to.y - from.y) / 2;
    const glow = context.createLinearGradient(from.x - dx, from.y - dy, to.x + dx, to.y + dy);
    for (let step = -4; step <= 4; step++) {
      const strength = Math.cos((step / 4) * (Math.PI / 2)) ** 2;
      const alpha = Math.round(strength * 255).toString(16).padStart(2, "0");
      glow.addColorStop((position + (step / 4) * PULSE_WIDTH + 0.5) / 2, color + alpha);
    }
    context.strokeStyle = glow;
    context.lineWidth = width + 0.5;
    context.globalAlpha = 0.65;
    context.shadowColor = color;
    context.shadowBlur = 5;
    context.stroke();
    context.shadowBlur = 0;
  }
  context.globalAlpha = 1;
}

import { useRef, useState } from "react";

const TRIGGER = 88; // px to drag before letting go does the action
const MAX = 120;

// A list row that does something when swiped, by finger or mouse. `right` and
// `left` are { label, icon, color, onAction } for a swipe in that direction.
// Both are real buttons behind the row: reaching one with the keyboard slides
// the row open.
export function SwipeRow({ right, left, disabled, children }) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startRef = useRef(null);

  function start(e) {
    if (!disabled && e.button === 0) startRef.current = e.clientX;
  }

  function move(e) {
    if (startRef.current === null) return;
    if (e.buttons === 0) return reset(); // mouse released outside the row
    const distance = e.clientX - startRef.current;
    if (!dragging) {
      if (Math.abs(distance) < 8) return; // a tap, not a swipe
      e.currentTarget.setPointerCapture(e.pointerId);
      setDragging(true);
    }
    setOffset(Math.max(-MAX, Math.min(MAX, distance)));
  }

  function reset() {
    startRef.current = null;
    setDragging(false);
    setOffset(0);
  }

  function end() {
    if (startRef.current === null) return;
    const action = offset >= TRIGGER ? right : offset <= -TRIGGER ? left : null;
    reset();
    action?.onAction();
  }

  const button = ({ label, icon, color, onAction }, side) => (
    <button
      disabled={disabled}
      onClick={onAction}
      onFocus={() => setOffset(side === "right" ? TRIGGER : -TRIGGER)}
      onBlur={() => setOffset(0)}
      // invisible at rest, or its colour would show at the rounded corners
      style={{ background: color, opacity: offset === 0 ? 0 : 1 }}
      className={`absolute inset-y-0 transition-opacity duration-200 flex w-1/2 items-center gap-1.5 px-4 text-sm font-semibold text-background ${side === "right" ? "left-0" : "right-0 justify-end"}`}
    >
      <span
        className={`flex items-center gap-1.5 transition-transform ${Math.abs(offset) >= TRIGGER ? "scale-110" : ""}`}
      >
        {icon}
        {label}
      </span>
    </button>
  );

  return (
    <div className="relative overflow-hidden rounded-2xl">
      {button(right, "right")}
      {button(left, "left")}
      <div
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={reset}
        style={{ transform: `translateX(${offset}px)` }}
        // pan-y: the browser keeps vertical scrolling, sideways swipes are ours
        className={`relative touch-pan-y select-none bg-background-dark ${dragging ? "" : "transition-transform duration-200"}`}
      >
        {children}
      </div>
    </div>
  );
}

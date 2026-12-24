import { useRef, useState } from "react";
import { morph, SETTLE_MS, TRIGGER } from "./morph";

const MAX = 120;
const GAP = 14; // px between a button and the text of the row

// A list row that does something when swiped, by finger or mouse. `right` and
// `left` are { label, icon, color, onAction } for a swipe in that direction.
// Swiping right turns the row's status dot into the button, blending from
// `dotColor` to the action's colour; the left button grows from the other end.
// Both are real buttons: reaching one with the keyboard slides the row open.
export function SwipeRow({ dotColor, right, left, disabled, children }) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [newColor, setNewColor] = useState(null); // the dot's, while saving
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
    reset();
    if (offset >= TRIGGER) swipedRight();
    else if (offset <= -TRIGGER) left.onAction();
  }

  // The dot keeps its new colour until the save is done, then follows
  // `dotColor` again: the new one, or the old one if saving failed.
  async function swipedRight() {
    setOffset(0);
    setNewColor(right.color);
    await right.onAction();
    setNewColor(null);
  }

  const shape = morph(offset);
  const leftShape = morph(-offset);
  const glide = {
    transitionDuration: dragging ? "0s" : `${SETTLE_MS}ms`,
  };

  return (
    <div className="relative overflow-hidden">
      <button
        disabled={disabled}
        onClick={left.onAction}
        onFocus={() => setOffset(-TRIGGER)}
        onBlur={() => setOffset(0)}
        style={{
          width: Math.max(0, -offset - GAP),
          height: leftShape.height,
          borderRadius: leftShape.radius,
          background: left.color,
          ...glide,
        }}
        className="absolute right-0 top-1/2 -translate-y-1/2 overflow-hidden text-background transition-all ease-out motion-reduce:transition-none"
      >
        <Label action={left} opacity={leftShape.label} glide={glide} />
      </button>
      <div
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={end}
        onPointerCancel={reset}
        style={{ transform: `translateX(${offset}px)`, ...glide }}
        // pan-y: the browser keeps vertical scrolling, sideways swipes are ours
        className="relative touch-pan-y select-none bg-background pl-[22px] transition-transform ease-out motion-reduce:transition-none"
      >
        {children}
      </div>
      <button
        disabled={disabled}
        onClick={swipedRight}
        onFocus={() => setOffset(TRIGGER)}
        onBlur={() => setOffset(0)}
        style={{
          width: shape.width,
          height: shape.height,
          borderRadius: shape.radius,
          background: `color-mix(in srgb, ${right.color} ${shape.progress * 100}%, ${newColor ?? dotColor})`,
          transform: `translate(${Math.min(0, offset)}px, -50%)`,
          ...glide,
        }}
        // taps and drags that start on the dot belong to the row under it
        className="pointer-events-none absolute left-0 top-1/2 overflow-hidden text-background transition-all ease-out motion-reduce:transition-none"
      >
        <Label action={right} opacity={shape.label} glide={glide} />
      </button>
    </div>
  );
}

function Label({ action, opacity, glide }) {
  return (
    <span
      style={{ opacity, ...glide }}
      className="serif absolute inset-0 flex items-center justify-center gap-1.5 whitespace-nowrap text-base transition-opacity motion-reduce:transition-none"
    >
      {action.icon}
      {action.label}
    </span>
  );
}

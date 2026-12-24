import { useState } from "react";
import { HiArrowUturnLeft, HiCheck, HiTrash } from "react-icons/hi2";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { SwipeRow } from "./SwipeRow";

const colorOf = (tried) => (tried ? "var(--tried)" : "var(--to-try)");

// Every restaurant, the ones to taste first, with a dot in the colour it has on
// the map. On small screens swipe right to switch it between to taste and
// tasted, left to delete; large ones show buttons.
export function PlaceList({ restaurants, busy, onToggle, onDelete }) {
  const isLarge = useMediaQuery("(min-width: 768px)");
  if (restaurants.length === 0) return null;
  const sorted = [...restaurants].sort(
    (a, b) => a.tried - b.tried || a.name.localeCompare(b.name),
  );
  const Row = isLarge ? ButtonsRow : SwipedRow;

  return (
    <div>
      {!isLarge && (
        <p className="mb-4 text-sm text-primary/70">
          Swipe right to mark as tasted, left to delete
        </p>
      )}
      <ul className="divide-y divide-border border-y border-border">
        {sorted.map((place) => (
          <li key={place.id}>
            <Row
              place={place}
              busy={busy}
              onToggle={() => onToggle(place)}
              onDelete={() => onDelete(place)}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

function SwipedRow({ place, busy, onToggle, onDelete }) {
  const ToggleIcon = place.tried ? HiArrowUturnLeft : HiCheck;
  return (
    <SwipeRow
      disabled={busy}
      dotColor={colorOf(place.tried)}
      right={{
        label: place.tried ? "To taste" : "Tasted",
        icon: <ToggleIcon className="h-4 w-4" />,
        color: colorOf(!place.tried),
        onAction: onToggle,
      }}
      left={{
        label: "Delete",
        icon: <HiTrash className="h-4 w-4" />,
        color: "var(--delete)",
        onAction: onDelete,
      }}
    >
      <PlaceInfo place={place} />
    </SwipeRow>
  );
}

function ButtonsRow({ place, busy, onToggle, onDelete }) {
  const [newColor, setNewColor] = useState(null); // the dot's, while saving

  async function toggle() {
    setNewColor(colorOf(!place.tried));
    await onToggle();
    setNewColor(null);
  }

  return (
    <div className="flex items-center gap-2">
      <span
        className={`statusDot mr-1.5 h-2 w-2 flex-shrink-0 rounded-full ${newColor ? "swelling" : ""}`}
        style={{ background: newColor ?? colorOf(place.tried) }}
      />
      <PlaceInfo place={place} />
      <button
        disabled={busy}
        onClick={toggle}
        className="softButton ml-3 w-32 flex-shrink-0"
      >
        {place.tried ? "Not tasted yet" : "Mark as tasted"}
      </button>
      <button
        disabled={busy}
        onClick={onDelete}
        aria-label={`Delete ${place.name}`}
        title="Delete"
        className="softButton w-8 flex-shrink-0 !p-0 hover:text-[color:var(--delete)]"
      >
        <HiTrash className="h-4 w-4" />
      </button>
    </div>
  );
}

function PlaceInfo({ place }) {
  const [showAddress, setShowAddress] = useState(false);
  // a finger has no hover: it opens and closes the address by tapping
  const onHover = (show) => (e) => e.pointerType === "mouse" && setShowAddress(show);

  return (
    <div className="flex min-w-0 flex-1 items-center">
      <p className="serif min-w-0 flex-1 truncate text-lg">{place.name}</p>
      <button
        aria-expanded={showAddress}
        onPointerEnter={onHover(true)}
        onPointerLeave={onHover(false)}
        onClick={() => setShowAddress(!showAddress)}
        className="min-h-11 max-w-[75%] flex-shrink-0 truncate pl-4 text-right text-sm text-primary/70"
      >
        {showAddress ? place.address : place.address.split(", ").pop()}
      </button>
    </div>
  );
}

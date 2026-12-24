import { HiArrowUturnLeft, HiCheck, HiTrash } from "react-icons/hi2";
import { useMediaQuery } from "../../hooks/useMediaQuery";
import { SwipeRow } from "./SwipeRow";

// Every restaurant, the ones to try first. On small screens swipe right to
// switch between tried and to try, left to delete; large ones show buttons.
export function PlaceList({ restaurants, busy, onToggle, onDelete }) {
  const isLarge = useMediaQuery("(min-width: 768px)");
  if (restaurants.length === 0) return null;
  const sorted = [...restaurants].sort(
    (a, b) => a.tried - b.tried || a.name.localeCompare(b.name),
  );
  return (
    <section>
      {!isLarge && (
        <p className="mb-4 text-center text-xs text-primary/60">
          Swipe right to mark as tasted, left to delete
        </p>
      )}
      <ul className="flex flex-col gap-2">
        {sorted.map((place) => {
          const ToggleIcon = place.tried ? HiArrowUturnLeft : HiCheck;
          return (
            <li key={place.id}>
              {isLarge ? (
                <div className="flex items-center gap-2 rounded-2xl bg-background-dark pr-3">
                  <PlaceInfo place={place} />
                  <button
                    disabled={busy}
                    onClick={() => onToggle(place)}
                    className={`${ROW_BUTTON} gap-1.5 px-4 text-sm font-semibold`}
                  >
                    <ToggleIcon className="h-4 w-4" />
                    {place.tried ? "Not tasted yet" : "Mark as tasted"}
                  </button>
                  <button
                    disabled={busy}
                    onClick={() => onDelete(place)}
                    aria-label={`Delete ${place.name}`}
                    title="Delete"
                    className={`${ROW_BUTTON} w-10 justify-center hover:text-[color:var(--delete)]`}
                  >
                    <HiTrash className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <SwipeRow
                  disabled={busy}
                  right={{
                    label: place.tried ? "To taste" : "Tasted",
                    icon: <ToggleIcon className="h-4 w-4" />,
                    color: place.tried ? "var(--to-try)" : "var(--tried)",
                    onAction: () => onToggle(place),
                  }}
                  left={{
                    label: "Delete",
                    icon: <HiTrash className="h-4 w-4" />,
                    color: "var(--delete)",
                    onAction: () => onDelete(place),
                  }}
                >
                  <PlaceInfo place={place} />
                </SwipeRow>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const ROW_BUTTON =
  "flex h-10 flex-shrink-0 items-center rounded-full bg-background-darker transition-colors hover:bg-background disabled:opacity-60";

function PlaceInfo({ place }) {
  return (
    <div className="flex min-h-16 min-w-0 flex-1 items-center gap-3 px-4 py-3">
      <span
        role="img"
        aria-label={place.tried ? "Tasted" : "To taste"}
        style={{ background: place.tried ? "var(--tried)" : "var(--to-try)" }}
        className="grid h-4 w-4 flex-shrink-0 place-items-center rounded-full text-background"
      >
        {place.tried && <HiCheck className="h-3 w-3" />}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[15px] font-semibold leading-snug">{place.name}</p>
        <p className="truncate text-[13px] leading-snug text-primary/60">{place.address}</p>
      </div>
    </div>
  );
}

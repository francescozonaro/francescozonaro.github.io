import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HiPlus } from "react-icons/hi2";
import ThemeToggle from "../components/ThemeToggle";
import { usePageIcon } from "../hooks/usePageIcon";
import { getAppIcon } from "../config/appIcons";
import { deletePlace, fetchPlaces, savePlace } from "./api/placesApi";
import { AddSheet } from "./components/AddSheet";
import { DeleteDialog } from "./components/DeleteDialog";
import { SETTLE_MS } from "./components/morph";
import { PlaceList } from "./components/PlaceList";
import { PlacesMap } from "./components/PlacesMap";
import "./font.css";
import "./restaurantMap.css";

const PASSCODE_KEY = "restaurant-map-passcode";

function readPasscode() {
  try {
    return localStorage.getItem(PASSCODE_KEY) ?? "";
  } catch {
    return "";
  }
}

function storePasscode(passcode) {
  try {
    localStorage.setItem(PASSCODE_KEY, passcode);
  } catch {
    // storage unavailable (private mode): asked again next visit
  }
}

export default function RestaurantMap() {
  usePageIcon(getAppIcon("restaurant-map"));

  const [passcode, setPasscode] = useState(readPasscode);
  const [rejected, setRejected] = useState(false);

  const changePasscode = useCallback((value, wasRejected = false) => {
    setPasscode(value);
    setRejected(wasRejected);
  }, []);
  // Kept across reloads, forgotten on leaving for another page of the site, so
  // coming back asks which map to open.
  useEffect(() => {
    storePasscode(passcode);
    return () => storePasscode("");
  }, [passcode]);

  const handleRejected = useCallback(() => changePasscode("", true), [changePasscode]);

  return (
    <div className="restaurantMap min-h-dvh bg-background text-primary">
      <div className="mx-auto w-[90%] max-w-6xl pb-16 pt-5">
        <header className="mb-6">
          <div className="flex items-center justify-between">
            <Link to="/" className="py-2 text-sm text-primary/60 hover:text-primary">
              Francesco Zonaro
            </Link>
            <ThemeToggle className="-mr-1" />
          </div>
          <h1 className="sr-only">Taste Map</h1>
        </header>

        {passcode ? (
          // `key`: another passcode is another map, so everything starts over
          <SavedMap
            key={passcode}
            passcode={passcode}
            onRejected={handleRejected}
          />
        ) : (
          <PasscodeForm rejected={rejected} onSubmit={changePasscode} />
        )}
      </div>
    </div>
  );
}

const NO_PLACES = []; // one shared array, so the map does not redraw while loading

function SavedMap({ passcode, onRejected }) {
  const [places, setPlaces] = useState(null); // null until first loaded
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState(null); // { name, address, lat, lng }
  const [bounds, setBounds] = useState("");
  const [deleting, setDeleting] = useState(null); // the place being asked about

  // Runs one API call and shows the list it answers with. True when it worked.
  const run = useCallback(
    (request, failure) =>
      request.then(
        (list) => {
          setPlaces(list);
          setError("");
          return true;
        },
        (err) => {
          if (err.status === 401) onRejected();
          else setError(err.status === 429 ? "Too many tries. Wait a minute." : failure);
          return false;
        },
      ),
    [onRejected],
  );

  const refresh = useCallback(
    () => run(fetchPlaces(passcode), "Could not load the places."),
    [run, passcode],
  );

  // Load now, and again whenever the page comes back to the front: phones keep
  // tabs open for days, and the other person may have added places.
  useEffect(() => {
    refresh();
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [refresh]);

  async function change(request, failure) {
    setBusy(true);
    const ok = await run(request, failure);
    setBusy(false);
    return ok;
  }

  function stopAdding() {
    setAdding(false);
    setDraft(null);
  }

  async function saveDraft() {
    const place = { ...draft, id: crypto.randomUUID(), kind: "restaurant", tried: false };
    if (await change(savePlace(passcode, place), "Could not save. Try again.")) stopAdding();
  }

  const restaurants = places?.filter((p) => p.kind === "restaurant") ?? [];
  const triedCount = restaurants.filter((p) => p.tried).length;

  return (
    <div className="flex flex-col gap-6">
      {adding ? (
        <AddSheet
          draft={draft}
          bounds={bounds}
          busy={busy}
          onDraft={setDraft}
          onSave={saveDraft}
          onCancel={stopAdding}
        />
      ) : (
        <div className="flex items-center justify-between gap-3">
          <p className="serif flex items-center gap-4 text-lg sm:text-xl">
            {places ? (
              <>
                <Count color="var(--to-try)">{restaurants.length - triedCount} to taste</Count>
                <Count color="var(--tried)">{triedCount} tasted</Count>
              </>
            ) : (
              !error && "Loading..."
            )}
          </p>
          <button
            disabled={!places}
            onClick={() => setAdding(true)}
            className="softButton flex-shrink-0"
          >
            <HiPlus className="h-4 w-4" /> Add place
          </button>
        </div>
      )}

      {error && (
        <p role="alert" className="flex items-center justify-between text-sm text-[color:var(--delete)]">
          {error}
          {!places && (
            <button onClick={refresh} className="min-h-11 px-3 underline">
              Retry
            </button>
          )}
        </p>
      )}

      <PlacesMap places={places ?? NO_PLACES} draft={draft} onBoundsChange={setBounds} />

      <PlaceList
        restaurants={restaurants}
        busy={busy}
        onToggle={(place) =>
          change(
            // the row moves to its new spot only once its dot has settled
            Promise.all([
              savePlace(passcode, { ...place, tried: !place.tried }),
              new Promise((resolve) => setTimeout(resolve, SETTLE_MS)),
            ]).then(([list]) => list),
            "Could not save. Try again.",
          )
        }
        onDelete={setDeleting}
      />

      {deleting && (
        <DeleteDialog
          name={deleting.name}
          onConfirm={() =>
            change(deletePlace(passcode, deleting.id), "Could not delete. Try again.")
          }
          onClose={() => setDeleting(null)}
        />
      )}
    </div>
  );
}

function Count({ color, children }) {
  return (
    <span className="flex items-center gap-1.5 whitespace-nowrap">
      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}

function PasscodeForm({ rejected, onSubmit }) {
  const [value, setValue] = useState("");
  return (
    <form
      className="mt-14"
      onSubmit={(e) => {
        e.preventDefault();
        onSubmit(value);
      }}
    >
      <label htmlFor="passcode" className="serif block text-2xl">
        Enter your map's passkey
      </label>
      <input
        id="passcode"
        // Not a login: a text field shown as dots, so password managers do not offer to save it.
        type="text"
        autoComplete="off"
        autoCapitalize="none"
        spellCheck={false}
        data-1p-ignore
        data-lpignore="true"
        data-bwignore
        required
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="inputField mt-3 block w-full max-w-sm py-3 text-base [-webkit-text-security:disc]"
      />
      {rejected && (
        <p role="alert" className="mt-3 text-sm text-[color:var(--delete)]">
          Wrong passkey.
        </p>
      )}
      <button className="inkButton mt-6">
        Open the map
      </button>
    </form>
  );
}

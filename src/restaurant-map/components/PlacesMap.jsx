import { useEffect, useRef, useState } from "react";
import { HiArrowsPointingOut } from "react-icons/hi2";
import { LngLatBounds, Map as MapLibre, Marker, setWorkerUrl } from "maplibre-gl";
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?url";
import "maplibre-gl/dist/maplibre-gl.css";
import { drawRays } from "../map/drawRays";
import { mapStyle } from "../map/mapStyle";

// The library looks for its worker next to itself, which bundling breaks.
setWorkerUrl(workerUrl);

// Italy, shown until there is a place to zoom to.
const START = { center: [12.5, 42.5], zoom: 4 };

// Heroicons "home"; markers are plain DOM, so it cannot be a React icon.
const HOME_ICON = `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M11.47 3.841a.75.75 0 0 1 1.06 0l8.69 8.69a.75.75 0 1 0 1.06-1.061l-8.689-8.69a2.25 2.25 0 0 0-3.182 0l-8.69 8.69a.75.75 0 1 0 1.061 1.06l8.69-8.689Z"/><path d="m12 5.432 8.159 8.159c.03.03.06.058.091.086v6.198c0 1.035-.84 1.875-1.875 1.875H15a.75.75 0 0 1-.75-.75v-4.5a.75.75 0 0 0-.75-.75h-3a.75.75 0 0 0-.75.75V21a.75.75 0 0 1-.75.75H5.625a1.875 1.875 0 0 1-1.875-1.875v-6.198a2.29 2.29 0 0 0 .091-.086L12 5.432Z"/></svg>`;

const isDark = () => document.documentElement.classList.contains("dark-theme");

// Places a canvas for the rays between the map and its markers, and keeps
// drawing on it. `getRays` answers the current [{ home, place, emphasis, phase }].
// Returns a function that stops it.
function addRays(map, getRays, getColor) {
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%;pointer-events:none";
  map.getCanvas().after(canvas);
  const context = canvas.getContext("2d");

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");

  const draw = () => {
    const { clientWidth, clientHeight } = map.getContainer();
    const ratio = window.devicePixelRatio;
    const width = Math.round(clientWidth * ratio);
    const height = Math.round(clientHeight * ratio);
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    context.clearRect(0, 0, clientWidth, clientHeight);
    const colors = { tried: getColor("--tried"), toTry: getColor("--to-try") };
    const rays = getRays().map(({ home, place, emphasis, phase }) => ({
      from: map.project([home.lng, home.lat]),
      to: map.project([place.lng, place.lat]),
      color: place.tried ? colors.tried : colors.toTry,
      tried: place.tried,
      emphasis,
      phase,
    }));
    drawRays(context, rays, still.matches ? undefined : performance.now());
  };
  map.on("render", draw); // keeps the rays glued to the map while it moves

  let frame;
  const loop = () => {
    if (!still.matches) draw();
    frame = requestAnimationFrame(loop);
  };
  loop();
  return () => cancelAnimationFrame(frame);
}

// The default view: every home and restaurant, with some room around them.
function showAll(map, places, animate) {
  const bounds = new LngLatBounds();
  for (const p of places) bounds.extend([p.lng, p.lat]);
  // more on the right, so the reset button never covers a place
  const padding = { top: 60, bottom: 60, left: 60, right: 90 };
  map.fitBounds(bounds, { padding, maxZoom: 14, animate });
}

function markerElement(kind, tag = "button") {
  const element = document.createElement(tag);
  element.className = "placeMarker";
  const shape = document.createElement("span");
  shape.className = `placeMarker-${kind}`;
  element.append(shape);
  if (kind === "home") shape.innerHTML = HOME_ICON;
  return element;
}

// Draws every place, with a curved ray from each home to each restaurant: green
// and solid when tried, coral and dotted when not. Tapping a place shows its name
// and highlights its rays, nothing more. `onBoundsChange` gets
// "west,south,east,north".
export function PlacesMap({ places, draft, onBoundsChange }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const raysRef = useRef([]);
  const fittedRef = useRef(0); // how many places the view was last fitted to
  const [selectedId, setSelectedId] = useState(null);

  useEffect(() => {
    const theme = getComputedStyle(containerRef.current); // live: follows the theme
    const getColor = (name) => theme.getPropertyValue(name).trim();
    const currentStyle = () => mapStyle((name) => getColor(`--map-${name}`));

    let dark = isDark();
    const map = new MapLibre({
      container: containerRef.current,
      style: currentStyle(),
      attributionControl: { compact: true },
      dragRotate: false,
      touchPitch: false,
      ...START,
    });
    map.touchZoomRotate.disableRotation();
    map.keyboard.disableRotation();
    map.on("click", () => setSelectedId(null));
    mapRef.current = map;
    fittedRef.current = 0;
    const stopRays = addRays(map, () => raysRef.current, getColor);

    // Fold the credits into their "i" button once they have been readable for a
    // while, as OpenStreetMap allows.
    const foldCredits = setTimeout(() => {
      const credits = containerRef.current?.querySelector(".maplibregl-ctrl-attrib");
      credits?.classList.remove("maplibregl-compact-show");
      credits?.removeAttribute("open");
    }, 5000);

    // The theme toggle only changes a class on <html>.
    const observer = new MutationObserver(() => {
      if (isDark() === dark) return;
      dark = !dark;
      map.setStyle(currentStyle());
    });
    observer.observe(document.documentElement, { attributeFilter: ["class"] });
    return () => {
      clearTimeout(foldCredits);
      observer.disconnect();
      stopRays();
      map.remove();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    const handleMove = () => onBoundsChange(map.getBounds().toArray().flat().join(","));
    map.on("moveend", handleMove);
    return () => map.off("moveend", handleMove);
  }, [onBoundsChange]);

  // Start on the default view, and go back to it when a place is added or removed.
  useEffect(() => {
    if (places.length === 0 || fittedRef.current === places.length) return;
    showAll(mapRef.current, places, fittedRef.current > 0);
    fittedRef.current = places.length;
  }, [places]);

  useEffect(() => {
    const homes = places.filter((p) => p.kind === "home");
    const restaurants = places.filter((p) => p.kind === "restaurant");
    const anySelected = places.some((p) => p.id === selectedId);
    raysRef.current = restaurants.flatMap((place, index) =>
      homes.map((home) => {
        const lit = place.id === selectedId || home.id === selectedId;
        return {
          home,
          place,
          emphasis: lit ? "lit" : anySelected ? "dim" : undefined,
          phase: (index * 0.31) % 1, // per restaurant: the glows from all homes arrive together
        };
      }),
    );
    mapRef.current.triggerRepaint();
  }, [places, selectedId]);

  useEffect(() => {
    const markers = places.map((place) => {
      const isHome = place.kind === "home";
      const element = markerElement(isHome ? "home" : place.tried ? "tried" : "toTry");
      const status = isHome ? "home" : place.tried ? "tasted" : "to taste";
      element.setAttribute("aria-label", `${place.name} (${status})`);
      element.addEventListener("click", (e) => {
        e.stopPropagation(); // a click on the map itself clears the selection
        setSelectedId(place.id);
      });
      if (place.id === selectedId) {
        const label = document.createElement("span");
        label.className = "placeMarker-label";
        label.textContent = place.name;
        element.append(label);
        element.style.zIndex = 1;
      }
      return new Marker({ element }).setLngLat([place.lng, place.lat]);
    });
    if (draft) {
      const element = markerElement("draft", "div");
      markers.push(new Marker({ element }).setLngLat([draft.lng, draft.lat]));
    }
    markers.forEach((marker) => marker.addTo(mapRef.current));
    return () => markers.forEach((marker) => marker.remove());
  }, [places, selectedId, draft]);

  const draftLat = draft?.lat;
  const draftLng = draft?.lng;
  useEffect(() => {
    if (draftLat !== undefined) {
      mapRef.current.flyTo({ center: [draftLng, draftLat], zoom: 14, duration: 1200 });
    }
  }, [draftLat, draftLng]);

  // `isolate` keeps the map's own z-indexes inside it.
  return (
    <div className="relative isolate h-[50dvh] overflow-hidden">
      <div ref={containerRef} className="h-full" />
      {places.length > 0 && (
        <button
          onClick={() => showAll(mapRef.current, places, true)}
          aria-label="Reset the map view"
          title="Reset view"
          className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded bg-background text-primary"
        >
          <HiArrowsPointingOut className="h-5 w-5" />
        </button>
      )}
    </div>
  );
}

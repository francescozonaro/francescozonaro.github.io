import { fetchJson, withTimeout } from "../../api/fetchJson";
import { shortAddress } from "./shortAddress";

// In development the page talks to a local Worker (see the README), so trying
// things out never touches the real list.
export const RESTAURANT_MAP_WORKER_URL = import.meta.env.DEV
  ? "http://localhost:8787"
  : "https://restaurant-map.turtleunderablanket.workers.dev";

// Every call answers with the full, current list of places.
function request(passcode, { query = "", ...init } = {}) {
  return withTimeout({ label: "Places" }, async (signal) => {
    const res = await fetch(`${RESTAURANT_MAP_WORKER_URL}/${query}`, {
      ...init,
      cache: "no-store",
      signal,
      headers: { Authorization: `Bearer ${encodeURIComponent(passcode)}` },
    });
    if (!res.ok) {
      throw Object.assign(new Error(`Places request failed: ${res.status}`), {
        status: res.status,
      });
    }
    return (await res.json()).places;
  });
}

export const fetchPlaces = (passcode) => request(passcode);

export const savePlace = (passcode, place) =>
  request(passcode, { method: "PUT", body: JSON.stringify(place) });

export const deletePlace = (passcode, id) =>
  request(passcode, { method: "DELETE", query: `?id=${encodeURIComponent(id)}` });

// OpenStreetMap's free search. Its usage policy forbids search-as-you-type:
// call this only when the user submits. `bounds` ("west,north,east,south")
// ranks results near the visible map first.
export async function searchAddress(text, bounds) {
  const params = new URLSearchParams({ q: text, format: "jsonv2", addressdetails: 1, limit: 5 });
  if (bounds) params.set("viewbox", bounds);
  const results = await fetchJson(`https://nominatim.openstreetmap.org/search?${params}`, {
    label: "Search",
  });
  return results.map((r) => ({
    id: r.place_id,
    name: (r.name || shortAddress(r)).slice(0, 100),
    address: shortAddress(r),
    lat: Number(r.lat),
    lng: Number(r.lon),
  }));
}

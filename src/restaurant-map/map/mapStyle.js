// Our own minimal map: land, water, parks, main roads and town names, nothing
// else. `color(name)` gives the --map-<name> colour of the current theme.
// Data: OpenFreeMap (free, no key), in the OpenMapTiles format.
const FONT = ["Bricolage Grotesque Medium", "Bricolage Grotesque"];

const byZoom = (...stops) => ["interpolate", ["exponential", 1.4], ["zoom"], ...stops];
const classIs = (...classes) => ["in", ["get", "class"], ["literal", classes]];

export function mapStyle(color) {
  const layer = (id, type, sourceLayer, rest) => ({
    id,
    type,
    source: "map",
    "source-layer": sourceLayer,
    ...rest,
  });
  const road = (id, classes, minzoom, width) =>
    layer(id, "line", "transportation", {
      minzoom,
      filter: classIs(...classes),
      layout: { "line-cap": "round", "line-join": "round" },
      paint: { "line-color": color("road"), "line-width": width },
    });
  const names = (id, classes, zooms, size) =>
    layer(id, "symbol", "place", {
      ...zooms,
      filter: classIs(...classes),
      layout: {
        "text-field": ["get", "name"],
        "text-font": FONT,
        "text-size": size,
        "text-padding": 12,
        "text-max-width": 8,
      },
      paint: {
        "text-color": color("label"),
        "text-halo-color": color("land"),
        "text-halo-width": 1.5,
      },
    });

  return {
    version: 8,
    sources: { map: { type: "vector", url: "https://tiles.openfreemap.org/planet" } },
    layers: [
      { id: "land", type: "background", paint: { "background-color": color("land") } },
      layer("woods", "fill", "landcover", {
        filter: classIs("wood", "grass"),
        paint: { "fill-color": color("park"), "fill-opacity": 0.6 },
      }),
      layer("parks", "fill", "park", {
        minzoom: 9,
        paint: { "fill-color": color("park"), "fill-opacity": 0.6 },
      }),
      layer("water", "fill", "water", { paint: { "fill-color": color("water") } }),
      layer("rivers", "line", "waterway", {
        filter: classIs("river"),
        paint: { "line-color": color("water"), "line-width": byZoom(7, 0.8, 14, 4) },
      }),
      layer("buildings", "fill", "building", {
        minzoom: 14,
        paint: { "fill-color": color("building") },
      }),
      road("streets", ["minor", "service"], 13, byZoom(13, 1, 17, 8)),
      road("roads", ["secondary", "tertiary"], 10, byZoom(10, 0.6, 17, 14)),
      road("main-roads", ["motorway", "trunk", "primary"], 6, byZoom(6, 0.5, 10, 1.6, 17, 18)),
      layer("borders", "line", "boundary", {
        filter: ["==", ["get", "admin_level"], 2],
        paint: { "line-color": color("label"), "line-opacity": 0.3 },
      }),
      names("suburbs", ["suburb", "quarter", "neighbourhood"], { minzoom: 12 }, 12),
      names("villages", ["village"], { minzoom: 11 }, 12),
      names("towns", ["town"], { minzoom: 8.5 }, byZoom(8, 11, 13, 16)),
      names("cities", ["city"], { minzoom: 5 }, byZoom(5, 12, 12, 24)),
      names("countries", ["country"], { maxzoom: 5.5 }, 14),
    ],
  };
}

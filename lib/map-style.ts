import type { FeatureCollection, Polygon } from "geojson";
import type { Point } from "@/data/projects";
import type { StyleSpecification, Map as MapLibreMap } from "maplibre-gl";
import { bounds } from "./camera";

export const baseStyle: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    overview: { type: "image", url: "/map/overview.webp", coordinates: bounds },
    karachi: { type: "image", url: "/map/karachi.webp", coordinates: bounds },
    corridors: { type: "geojson", data: corridorSource([]) },
    blocks: { type: "geojson", data: "/map/buildings.geojson" },
  },
  layers: [
    { id: "ground", type: "background", paint: { "background-color": "#172637" } },
    { id: "overview", source: "overview", type: "raster", paint: { "raster-fade-duration": 0 } },
    {
      id: "streets",
      source: "karachi",
      type: "raster",
      minzoom: 12,
      paint: { "raster-fade-duration": 0 },
    },
    {
      id: "buildings",
      source: "blocks",
      type: "fill-extrusion",
      paint: {
        "fill-extrusion-color": "#52667a",
        "fill-extrusion-height": ["get", "h"],
        "fill-extrusion-opacity": 0.76,
      },
    },
    {
      id: "ribbons",
      type: "fill-extrusion",
      source: "corridors",
      paint: {
        "fill-extrusion-color": ["get", "color"],
        "fill-extrusion-opacity": 0.74,
        "fill-extrusion-height": ["interpolate", ["linear"], ["zoom"], 10, 65, 12, 28, 14, 8, 17, 2],
      },
    },
  ],
};

export function addDetail(map: MapLibreMap) {
  const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
  if (token) {
    map.addSource("satellite", {
      type: "raster",
      tiles: [
        "https://api.mapbox.com/v4/mapbox.satellite/{z}/{x}/{y}@2x.jpg90?access_token=" +
          encodeURIComponent(token),
      ],
      tileSize: 256,
    });
    map.addLayer(
      {
        id: "satellite",
        type: "raster",
        source: "satellite",
        minzoom: 13,
        paint: { "raster-opacity": 0.65 },
      },
      "buildings",
    );
  }
  map.addSource("osm", { type: "vector", url: "https://tiles.openfreemap.org/planet" });
  map.addLayer(
    {
      id: "detail-roads",
      source: "osm",
      "source-layer": "transportation",
      type: "line",
      minzoom: 13,
      paint: {
        "line-width": ["interpolate", ["linear"], ["zoom"], 13, 1, 17, 7],
        "line-color": [
          "match",
          ["get", "class"],
          ["motorway", "trunk", "primary"],
          "#8394a7",
          "#435468",
        ],
      },
    },
    "buildings",
  );
  map.addLayer({
    id: "detail-blocks",
    source: "osm",
    "source-layer": "building",
    type: "fill-extrusion",
    minzoom: 13,
    paint: {
      "fill-extrusion-color": "#4a5e75",
      "fill-extrusion-height": ["coalesce", ["get", "render_height"], 12],
      "fill-extrusion-base": ["coalesce", ["get", "render_min_height"], 0],
      "fill-extrusion-opacity": 0.85,
    },
  });
  const name = ["coalesce", ["get", "name:en"], ["get", "name:latin"], ["get", "name"]] as never;
  const halo = { "text-halo-color": "#0c1828", "text-halo-width": 1.6 };
  map.addLayer({
    id: "street-names",
    source: "osm",
    "source-layer": "transportation_name",
    type: "symbol",
    minzoom: 13.5,
    layout: {
      "symbol-placement": "line",
      "symbol-spacing": 340,
      "text-field": name,
      "text-font": ["Noto Sans Regular"],
      "text-size": ["interpolate", ["linear"], ["zoom"], 13.5, 10, 17, 14],
    },
    paint: { ...halo, "text-color": "#c3d0e0" },
  });
  map.addLayer({
    id: "landmark-names",
    source: "osm",
    "source-layer": "poi",
    type: "symbol",
    minzoom: 14.5,
    filter: [
      "in",
      ["get", "class"],
      [
        "literal",
        [
          "hospital",
          "college",
          "school",
          "bus",
          "railway",
          "park",
          "stadium",
          "place_of_worship",
          "police",
        ],
      ],
    ],
    layout: {
      "text-field": name,
      "text-font": ["Noto Sans Regular"],
      "text-size": 11,
      "text-max-width": 9,
      "symbol-sort-key": ["coalesce", ["get", "rank"], 99],
      "text-padding": 12,
    },
    paint: { ...halo, "text-color": "#8fb3c9" },
  });
}

// Build narrow ground ribbons beneath the clickable SVG centerlines.
// Heights are exaggerated at city scale and taper toward street scale.
export function corridorSource(routes: { path: Point[]; color: string }[]): FeatureCollection<Polygon> {
  return {
    type: "FeatureCollection",
    features: routes.flatMap(({ path, color }) =>
      path.slice(1).map(([x, y], index) => {
        const [x0, y0] = path[index];
        const dx = (x - x0) * 0.907,
          dy = y - y0;
        const length = Math.hypot(dx, dy) || 1;
        const a = (0.00015 * dy) / length / 0.907,
          b = (-0.00015 * dx) / length;
        return {
          type: "Feature" as const,
          properties: { color },
          geometry: {
            type: "Polygon" as const,
            coordinates: [
              [
                [x0 + a, y0 + b],
                [x0 - a, y0 - b],
                [x - a, y - b],
                [x + a, y + b],
                [x0 + a, y0 + b],
              ],
            ],
          },
        };
      }),
    ),
  };
}

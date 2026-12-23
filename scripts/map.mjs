// Rebuild the local Karachi overview from OpenFreeMap / OpenStreetMap vector data (ODbL).
import { VectorTile } from "@mapbox/vector-tile";
import { PbfReader } from "pbf";
import sharp from "sharp";
import fs from "node:fs/promises";

const left = 5614,
  top = 3504,
  columns = 16,
  rows = 11,
  size = 384;
const cache = ".karachi-cache";
await fs.mkdir(cache, { recursive: true });
const url = process.argv.includes("--cached")
  ? null
  : (await (await fetch("https://tiles.openfreemap.org/planet")).json()).tiles[0];
const queue = Array.from({ length: columns * rows }, (_, i) => [
  left + (i % columns),
  top + Math.floor(i / columns),
]);
const images = [],
  features = [];
async function load(x, y) {
  const name = cache + "/" + x + "-" + y + ".pbf";
  try {
    return await fs.readFile(name);
  } catch {
    if (!url) throw new Error("Missing cached tile " + name);
    for (let retries = 0; retries < 3; retries++) {
      const response = await fetch(url.replace("{z}", 13).replace("{x}", x).replace("{y}", y));
      if (response.ok) {
        const bytes = new Uint8Array(await response.arrayBuffer());
        await fs.writeFile(name, bytes);
        return bytes;
      }
      await new Promise((r) => setTimeout(r, 2000));
    }
    throw new Error(name);
  }
}
async function render(x, y) {
  const { layers } = new VectorTile(new PbfReader(await load(x, y)));
  const paths = {};
  for (const key of [
    "water",
    "landcover",
    "landuse",
    "transportation",
    "aeroway",
    "building",
    "waterway",
  ]) {
    const layer = layers[key];
    if (!layer) continue;
    for (let i = 0; i < layer.length; i++) {
      const feature = layer.feature(i);
      const kind = feature.properties.class;
      let id = key;
      if (key === "landuse" || key === "landcover") {
        if (
          ["wood", "grass", "park", "pitch", "playground", "forest", "cemetery", "wetland"].includes(
            kind,
          )
        )
          id = "park";
        else if (
          [
            "university",
            "military",
            "industrial",
            "school",
            "hospital",
            "college",
            "commercial",
          ].includes(kind)
        )
          id = "area";
        else continue;
      }
      if (key === "transportation") id = kind;
      if (key === "aeroway" && kind !== "runway") continue;
      const parts = feature.loadGeometry();
      for (const line of parts) {
        if (line.length < 2) continue;
        paths[id] = (paths[id] || "") + "M" + line.map((p) => p.x + " " + p.y).join("L");
        if (id === "building" && x >= 5618 && x <= 5626 && y >= 3508 && y <= 3513 && line.length <= 14) {
          const p = line[0];
          if (p.x < 0 || p.y < 0 || p.x >= 4096 || p.y >= 4096) continue;
          const ring = line.map((pt) => [
            +((360 * (x + pt.x / 4096)) / 8192 - 180).toFixed(6),
            +latitude(y + pt.y / 4096).toFixed(6),
          ]);
          features.push({
            type: "Feature",
            properties: { h: 18 + ((p.x * 47 + p.y) % 82) },
            geometry: { type: "Polygon", coordinates: [ring] },
          });
        }
      }
    }
  }
  let svg =
    '<svg xmlns="http://www.w3.org/2000/svg" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 4096 4096"><rect width="4096" height="4096" fill="#182536"/>';
  const draw = (k, color, w = 0) => {
    if (paths[k])
      svg +=
        '<path d="' +
        paths[k] +
        '" fill="' +
        (w ? "none" : color) +
        '" stroke="' +
        color +
        '" stroke-width="' +
        w +
        '" stroke-linecap="round" stroke-linejoin="round"/>';
  };
  draw("area", "#202f40");
  draw("park", "#173b3c");
  draw("building", "#2c3c4d");
  draw("water", "#06314e");
  draw("waterway", "#0b3853", 14);
  draw("aeroway", "#485b6a", 42);
  draw("rail", "#344658", 9);
  draw("service", "#293849", 7);
  draw("minor", "#405468", 9);
  draw("tertiary", "#4a5f75", 12);
  for (const k of ["secondary", "primary", "motorway", "trunk"]) draw(k, "#0d1a29", 28);
  draw("secondary", "#566b81", 17);
  draw("primary", "#61778e", 21);
  draw("trunk", "#65788d", 21);
  draw("motorway", "#687b90", 22);
  const input = await sharp(Buffer.from(svg + "</svg>"))
    .png()
    .toBuffer();
  images.push({ input, left: (x - left) * size, top: (y - top) * size });
}
function latitude(y) {
  return (180 / Math.PI) * Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 8192)));
}
await Promise.all(
  Array.from({ length: 4 }, async () => {
    while (queue.length) await render(...queue.shift());
  }),
);
console.log("Tiles", images.length, "buildings", features.length);
features.sort((a, b) => a.geometry.coordinates[0][0][0] - b.geometry.coordinates[0][0][0]);
await fs.writeFile(
  "public/map/buildings.geojson",
  JSON.stringify({ type: "FeatureCollection", features }),
);
await sharp({
  create: { width: size * columns, height: size * rows, channels: 3, background: "#182536" },
})
  .composite(images)
  .webp({ quality: 91 })
  .toFile("public/map/karachi.webp");
await sharp("public/map/karachi.webp")
  .resize(3072)
  .sharpen({ sigma: 1.1, m1: 1, m2: 1.5 })
  .webp({ quality: 93 })
  .toFile("public/map/overview.webp");
console.log(
  (left * 360) / 8192 - 180,
  latitude(top),
  ((left + columns) * 360) / 8192 - 180,
  latitude(top + rows),
);

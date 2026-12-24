import type { Point } from "@/data/projects";

export type Camera = { center: Point; zoom: number; pitch: number; width: number; height: number };
export const bounds: [Point, Point, Point, Point] = [
  [66.708984375, 25.16517337],
  [67.412109375, 25.16517337],
  [67.412109375, 24.72687487],
  [66.708984375, 24.72687487],
];
export const origin: Point = [67.055, 24.882];
export type Span = [number, number];
/** Zoom that fits a span of degrees in a view. Defaults to the built-up city. */
export const cityZoom = (w: number, h: number, [lng, lat]: Span = [0.343, 0.148]) =>
  Math.log2((Math.max(1, Math.min(w / lng, h / lat)) * 360) / 512);
const degrees = 180 / Math.PI;
const merc = (lat: number) => Math.asinh(Math.tan(lat / degrees)) * degrees;
const unmerc = (y: number) => Math.atan(Math.sinh(y / degrees)) * degrees;
// Same camera convention as MapLibre with north locked and a 36.87 degree vertical field of view.
export function projector({ width, height, center, pitch, zoom }: Camera) {
  const d = 1.5 * height,
    scale = (512 * 2 ** zoom) / 360,
    cos = Math.cos(pitch / degrees),
    sin = Math.sin(pitch / degrees);
  const north = merc(center[1]);
  const plane = ([lng, lat]: Point): Point => [(lng - center[0]) * scale, (north - merc(lat)) * scale];
  function project(p: Point): Point {
    const [x, y] = plane(p);
    const r = d / Math.max(1, d - y * sin);
    return [width / 2 + x * r, height / 2 + y * cos * r];
  }
  function unproject(x: number, y: number): Point {
    const dy = y - height / 2,
      worldY = (dy * d) / (d * cos + dy * sin);
    return [
      center[0] + ((x - width / 2) * (1 - (worldY * sin) / d)) / scale,
      unmerc(north - worldY / scale),
    ];
  }
  const [x, y] = plane(bounds[0]),
    [x2, y2] = plane(bounds[2]);
  const imageStyle = {
    width: x2 - x,
    height: y2 - y,
    transformOrigin: "0 0",
    transform:
      "translate(" +
      width / 2 +
      "px," +
      height / 2 +
      "px) perspective(" +
      d +
      "px) rotateX(" +
      pitch +
      "deg) translate(" +
      x +
      "px," +
      y +
      "px)",
  };
  return { project, unproject, imageStyle };
}
export const inCity = ([x, y]: Point) => x >= 66.77 && x <= 67.36 && y >= 24.75 && y <= 25.12;

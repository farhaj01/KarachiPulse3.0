import type { Point } from "../data/projects";

const LNG = 0.907; // cos(latitude) at Karachi
const METRES = 111320;
export const metres = (a: Point, b: Point) => Math.hypot((a[0] - b[0]) * LNG, a[1] - b[1]) * METRES;

/** Nearest place on a line: metres away from it, and metres along it from the start. */
export function locate(p: Point, line: Point[]) {
  let along = 0,
    run = 0,
    away = Infinity;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i];
    const dx = (b[0] - a[0]) * LNG,
      dy = b[1] - a[1];
    const length = metres(a, b);
    const t = Math.max(
      0,
      Math.min(1, ((p[0] - a[0]) * LNG * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)),
    );
    const d = metres(p, [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    if (d < away) {
      away = d;
      along = run + length * t;
    }
    run += length;
  }
  return { away, along };
}
export function pointAt(line: Point[], along: number): Point {
  let run = 0;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i],
      length = metres(a, b);
    if (run + length >= along) {
      const t = length ? Math.max(0, (along - run) / length) : 0;
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    run += length;
  }
  return line[line.length - 1];
}
export function slice(line: Point[], from: number, to: number): Point[] {
  const middle: Point[] = [];
  let run = 0;
  line.forEach((p, i) => {
    if (i) run += metres(line[i - 1], p);
    if (run > from && run < to) middle.push(p);
  });
  return [pointAt(line, from), ...middle, pointAt(line, to)];
}

/** Shift a line on screen to the left of its direction of travel, so paired carriageways stay apart. */
export function shift(line: Point[], by: number): Point[] {
  if (!by) return line;
  return line.map(([x, y], i) => {
    const [x0, y0] = line[Math.max(0, i - 1)],
      [x1, y1] = line[Math.min(line.length - 1, i + 1)];
    const length = Math.hypot(x1 - x0, y1 - y0) || 1;
    return [x + ((y1 - y0) / length) * by, y - ((x1 - x0) / length) * by];
  });
}

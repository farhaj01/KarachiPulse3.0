"use client";
import type { CSSProperties } from "react";
import { ArrowUpFromLine, Ban, BusFront, Check, Droplets, Globe2, type LucideIcon } from "lucide-react";
import type { Point } from "@/data/projects";
import {
  conditions,
  landmarks,
  lanes,
  spots,
  workById,
  workPoint,
  works,
  type Condition,
  type Work,
} from "@/data/corridor";
import { eastbound } from "@/data/corridor-geometry";
import { pointAt, shift } from "@/lib/geo";
import type { Camera } from "@/lib/camera";

const major = [
  "Numaish Chowrangi",
  "Jail Chowrangi",
  "Hassan Square",
  "NIPA Chowrangi",
  "Mosamiyat",
  "Safoora Chowrangi",
];
const places = landmarks.map((l) => ({ ...l, point: pointAt(eastbound, l.at) }));
/** Colours for the raised ribbons that MapLibre draws under the lanes. */
export const laneRoutes = lanes.map((l) => ({ path: l.path, color: conditions[l.condition].color }));

export const conditionIcons: Record<Condition, LucideIcon> = {
  Closed: Ban,
  "Two-way": ArrowUpFromLine,
  Works: BusFront,
  Open: Check,
};
/** Icon for each entry, by id. */
export const workIcons: Record<string, LucideIcon> = Object.fromEntries(
  works.map((w) => [
    w.id,
    w.id === "globe"
      ? Globe2
      : w.kinds.includes("Water pipeline")
        ? Droplets
        : conditionIcons[w.condition],
  ]),
);

/** Arrowheads along a screen line, pointing the way traffic moves. */
function arrows(line: Point[], both: boolean) {
  const marks: string[] = [];
  let next = 45,
    run = 0,
    flip = false;
  for (let i = 1; i < line.length; i++) {
    const [x0, y0] = line[i - 1],
      [x1, y1] = line[i];
    const length = Math.hypot(x1 - x0, y1 - y0);
    while (length && run + length >= next && marks.length < 60) {
      const t = (next - run) / length;
      const angle = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI + (both && flip ? 180 : 0);
      marks.push(
        "translate(" + (x0 + (x1 - x0) * t) + "," + (y0 + (y1 - y0) * t) + ") rotate(" + angle + ")",
      );
      flip = !flip;
      next += both ? 60 : 110;
    }
    run += length;
  }
  return marks;
}

export function Lanes({
  project,
  camera,
  select,
  selected,
  shown,
}: {
  project: (p: Point) => Point;
  camera: Camera;
  select?: (id: string) => void;
  selected?: string;
  shown?: (w: Work) => boolean;
}) {
  // Carriageways sit under 3 px apart at city scale, so they are drawn apart until the map catches up.
  const gap = Math.max(0, Math.min(3.6, (15.6 - camera.zoom) * 1.9)) * (camera.zoom < 12 ? 0.75 : 1);
  const width = camera.zoom < 12 ? 3.6 : camera.zoom < 14 ? 5 : 7;
  return (
    <svg className="roads lanes" width={camera.width} height={camera.height} aria-hidden="true">
      {lanes.map((lane) => {
        const work = workById(lane.work)!;
        const { color } = conditions[lane.condition];
        const line = shift(lane.path.map(project), gap);
        const points = line.map((p) => p.join(",")).join(" ");
        const active = selected === lane.work;
        const dim = (shown && !shown(work)) || (selected && !active && !!workById(selected)?.sides);
        return (
          <g
            key={lane.work + lane.side}
            opacity={dim ? 0.3 : 1}
            className={select ? undefined : "inert"}
            onClick={select && (() => select(lane.work))}
          >
            <polyline points={points} stroke="#071225" strokeWidth={width + 3} />
            <polyline
              points={points}
              stroke={color}
              strokeWidth={active ? width + 1.5 : width}
              strokeLinecap={lane.condition === "Closed" ? "butt" : "round"}
              strokeDasharray={lane.condition === "Closed" ? "9 5" : undefined}
            />
            {camera.zoom >= 13 &&
              lane.condition !== "Closed" &&
              arrows(line, lane.condition === "Two-way").map((t) => (
                <path key={t} transform={t} d="M-3 -4 L2 0 L-3 4" stroke="#071225" strokeWidth={2} />
              ))}
            {select && (
              <polyline points={points} stroke="transparent" strokeWidth={18} className="hit" />
            )}
          </g>
        );
      })}
    </svg>
  );
}
export function Landmarks({ project, camera }: { project: (p: Point) => Point; camera: Camera }) {
  return places.map(({ name, point }) => {
    if (camera.zoom < 13.2 && !major.includes(name)) return null;
    if (camera.zoom < 10.8) return null;
    const [left, top] = project(point);
    return (
      <span key={name} className="landmark" style={{ left, top }}>
        {name.replace(camera.zoom < 13.2 ? / Chowrangi$/ : /$^/, "")}
      </span>
    );
  });
}
export function SpotPins({
  project,
  select,
  selected,
  shown,
}: {
  project: (p: Point) => Point;
  select: (id: string) => void;
  selected?: string;
  shown?: (w: Work) => boolean;
}) {
  return spots
    .filter((w) => !shown || shown(w))
    .map((w) => {
      const Icon = workIcons[w.id];
      const [left, top] = project(workPoint(w));
      return (
        <button
          key={w.id}
          className={"pin" + (selected === w.id ? " hot" : "")}
          style={{ left, top, "--pin": conditions[w.condition].color } as CSSProperties}
          aria-label={w.name + ", " + conditions[w.condition].label}
          aria-pressed={selected === w.id}
          onClick={() => select(w.id)}
        >
          <Icon size={16} strokeWidth={2.5} />
          <span className="map-tip">{w.name}</span>
        </button>
      );
    });
}

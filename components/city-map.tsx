"use client";
import { useEffect, useState, useMemo, useRef, type CSSProperties } from "react";
import {
  Layers3,
  Map as MapIcon,
  Maximize,
  Minimize,
  HardHat,
  CarFront,
  MessageSquareWarning,
  Droplets,
  Check,
  Construction,
  TriangleAlert,
  MapPin,
  X,
  BusFront,
  Lightbulb,
  ChevronDown,
} from "lucide-react";
import {
  colors,
  projects,
  roads,
  districts,
  type Point,
  type Project,
  projectById,
  completion,
} from "@/data/projects";
import { congestion } from "@/data/feed";
import { laneRoutes, Landmarks, Lanes, SpotPins } from "./corridor-map";
import { conditions } from "@/data/corridor";
import { MapSurface } from "./map-surface";
import { useCity } from "./context";

const tabs = { Projects: HardHat, Traffic: CarFront, Complaints: MessageSquareWarning };
type Tab = keyof typeof tabs;
const flowColors = { Heavy: "#ff525c", Moderate: "#ffad21", Clear: "#13d597" };
const issueColors = { High: "#ff525c", Moderate: "#ffad21", Low: "#499aff" };
const labels: [string, number, number, number?][] = [
  ["Karachi", 67.008, 24.855],
  ["Clifton", 67.019, 24.808],
  ["DHA", 67.073, 24.801],
  ["Korangi", 67.132, 24.831],
  ["Malir", 67.187, 24.904],
  ["Baldia Town", 66.94, 24.889],
  ["Orangi Town", 66.974, 24.99],
  ["Gulshan-e-Iqbal", 67.119, 24.955],
  ["Gulistan-e-Jauhar", 67.155, 24.923, 12],
  ["Gulberg", 67.076, 24.985, 11],
  ["Nazimabad", 67.019, 24.962],
  ["Lyari", 66.989, 24.873, 12],
  ["Saddar", 67.028, 24.862, 12],
  ["North Karachi", 67.041, 25.017],
  ["Scheme 33", 67.164, 24.979],
  ["Shah Faisal", 67.146, 24.876, 12],
  ["Landhi", 67.189, 24.837, 12],
  ["Keamari", 66.969, 24.82],
  ["Arabian Sea", 66.955, 24.809],
  ["Gulshan-e-Maymar", 67.15, 25.021],
  ["Airport", 67.164, 24.905, 12],
  ["Surjani Town", 67.066, 25.064, 11],
  ["Garden", 67.02, 24.883, 12],
  ["SITE", 66.986, 24.911],
  ["Liaquatabad", 67.055, 24.918, 12],
];
function mapIcon(p: Project) {
  if (p.id === "BRT-01") return BusFront;
  if (p.id === "KIV-05") return Droplets;
  if (p.id === "LYR-07") return Lightbulb;
  return p.status === "Delayed"
    ? TriangleAlert
    : p.status === "Completed"
      ? Check
      : p.id === "CLF-09"
        ? Construction
        : HardHat;
}
export function CityMap({ initial = "Projects" as Tab }) {
  const { inspect, complaints, showTicket, showWork, traffic } = useCity();
  const [tab, setTab] = useState<Tab>(initial);
  const [hidden, hide] = useState<string[]>([]);
  const [district, filter] = useState("All districts");
  const [full, expand] = useState(false);
  const [layers, toggle] = useState(false);
  const [hover, setHover] = useState("");

  const pop = useRef<HTMLDivElement>(null);
  useEffect(() => {
    function dismiss(e: PointerEvent) {
      if (!pop.current?.contains(e.target as Node)) toggle(false);
    }
    function escape(e: KeyboardEvent) {
      if (e.key !== "Escape" || document.querySelector("dialog[open]")) return;
      if (layers) toggle(false);
      else expand(false);
    }
    document.addEventListener("pointerdown", dismiss);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", dismiss);
      document.removeEventListener("keydown", escape);
    };
  }, [layers]);
  useEffect(() => {
    if (!full) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = old;
    };
  }, [full]);
  const isActive = (p: Project) => district === "All districts" || p.district === district;
  const visible = projects.filter((p) => isActive(p) && !hidden.includes(p.id));
  const center = projects.find(isActive)?.point;
  const legend = tab === "Traffic" ? flowColors : tab === "Projects" ? colors : issueColors;
  const speed = (p: Project, index: number) =>
    traffic.find((t) => t.id === p.id && t.segment === index)?.speed ?? p.segments[index].speed;
  const color = (p: Project, i: number) => {
    const s = speed(p, i);
    return tab !== "Traffic" || p.id === "BRT-01"
      ? colors[p.status]
      : s === null
        ? "#93a4ba"
        : flowColors[congestion(s)];
  };
  const routes = useMemo(
    () =>
      tab === "Complaints"
        ? []
        : projects.flatMap((p) => {
            if (hidden.includes(p.id) || (district !== "All districts" && p.district !== district))
              return [];
            if (p.id === "BRT-01") return laneRoutes;
            return p.segments.map((s, index) => {
              const speed = traffic.find((t) => t.id === p.id && t.segment === index)?.speed ?? s.speed;
              return {
                path: s.path,
                color:
                  tab !== "Traffic"
                    ? colors[p.status]
                    : speed === null
                      ? "#93a4ba"
                      : flowColors[congestion(speed)],
              };
            });
          }),
    [hidden, district, tab, traffic],
  );
  return (
    <section className={"panel map-card" + (full ? " expanded" : "")} aria-label="City map">
      <div className="panel-head">
        <h2>
          <MapIcon className="accent" />
          City Map
        </h2>
        <div className="flex items-center gap-2">
          {tab !== "Complaints" && (
            <>
              <label className="district">
                <span>{district}</span>
                <ChevronDown size={14} />
                <select
                  aria-label="Filter map by district"
                  value={district}
                  onChange={(e) => filter(e.target.value)}
                >
                  {["All districts", ...districts].map((d) => (
                    <option key={d}>{d}</option>
                  ))}
                </select>
              </label>
              <div ref={pop} className="relative">
                <button
                  className="control"
                  aria-label="Map layers"
                  aria-expanded={layers}
                  onClick={() => toggle(!layers)}
                >
                  <Layers3 size={16} />
                  <span>Layers</span>
                  {hidden.length > 0 && <i />}
                </button>
                {layers && (
                  <div className="popover layers-pop">
                    <div className="flex items-center justify-between">
                      <b>Project layers</b>
                      <button
                        aria-label="Close layers"
                        className="icon-btn small"
                        onClick={() => toggle(false)}
                      >
                        <X />
                      </button>
                    </div>
                    <button
                      className="link"
                      onClick={() => hide(hidden.length ? [] : projects.map((p) => p.id))}
                    >
                      {hidden.length ? "Show all" : "Hide all"}
                    </button>
                    {projects.map((p) => (
                      <label key={p.id}>
                        <input
                          type="checkbox"
                          checked={!hidden.includes(p.id)}
                          onChange={() =>
                            hide(
                              hidden.includes(p.id)
                                ? hidden.filter((id) => id !== p.id)
                                : [...hidden, p.id],
                            )
                          }
                        />
                        {p.name}
                      </label>
                    ))}
                  </div>
                )}
              </div>
            </>
          )}
          <button
            className="control"
            aria-label={full ? "Exit full screen" : "Expand map"}
            onClick={() => expand(!full)}
          >
            {full ? <Minimize size={16} /> : <Maximize size={16} />}
          </button>
        </div>
      </div>
      <div className="map-view">
        <MapSurface
          routes={routes}
          focus={district !== "All districts" && tab !== "Complaints" ? center : undefined}
          level={district !== "All districts" && tab !== "Complaints" ? 11.75 : undefined}
        >
          {(project, camera) => {
            const coords = (p: Point) => {
              const [left, top] = project(p);
              return { left, top };
            };
            const close = camera.zoom >= 12.3;
            return (
              <>
                {labels.map(
                  ([name, lng, lat, min = 0]) =>
                    camera.zoom >= min &&
                    (camera.width > 550 ||
                      close ||
                      ![
                        "Gulshan-e-Maymar",
                        "SITE",
                        "Nazimabad",
                        "Gulshan-e-Iqbal",
                        "Malir",
                        "Keamari",
                      ].includes(name)) && (
                      <span
                        key={name}
                        className={
                          "place " + (name === "Karachi" ? "city" : name === "Arabian Sea" ? "sea" : "")
                        }
                        style={coords([lng, lat])}
                      >
                        {name}
                      </span>
                    ),
                )}
                {tab !== "Complaints" ? (
                  <>
                    <svg
                      className="roads"
                      width={camera.width}
                      height={camera.height}
                      aria-hidden="true"
                    >
                      {roads.features.map(({ geometry, properties: { project: id, segment: i } }) => {
                        const p = projectById(id);
                        if (!visible.includes(p) || id === "BRT-01") return null;
                        const line = geometry.coordinates.map((pt) => project(pt as Point));
                        const points = line.map((pt) => pt.join(",")).join(" ");
                        const stroke = color(p, i),
                          selected = hover === id;
                        return (
                          <g
                            key={id + i}
                            stroke={stroke}
                            strokeWidth={selected ? 6 : 4}
                            onMouseEnter={() => setHover(id)}
                            onMouseLeave={() => setHover("")}
                            onClick={() => inspect(p, i)}
                          >
                            <polyline points={points} opacity=".22" strokeWidth={selected ? 16 : 11} />
                            <polyline
                              points={points}
                              stroke="#071225"
                              strokeWidth={selected ? 8 : 6}
                              opacity=".75"
                            />
                            <polyline
                              points={points}
                              strokeDasharray={
                                tab === "Projects" && p.status === "Planned" ? "7 6" : undefined
                              }
                            />
                            {[line[0], line[line.length - 1]].map(([x, y], idx) => (
                              <circle
                                key={idx}
                                cx={x}
                                cy={y}
                                r={camera.width > 600 ? 3.25 : 2.5}
                                strokeWidth="2"
                                fill="#152336"
                              />
                            ))}
                            <polyline
                              points={points}
                              stroke="transparent"
                              strokeWidth={17}
                              className="hit"
                            />
                          </g>
                        );
                      })}
                    </svg>
                    {visible.some((p) => p.id === "BRT-01") && (
                      <>
                        <Lanes project={project} camera={camera} select={showWork} />
                        {close && <Landmarks project={project} camera={camera} />}
                        {close && <SpotPins project={project} select={showWork} />}
                      </>
                    )}
                    {visible.flatMap((p) =>
                      (close ? p.segments : [p.segments[0]]).map((s, i) => {
                        const Icon = mapIcon(p);
                        const point = close ? s.path[Math.floor(s.path.length / 2)] : p.point;
                        const name = close ? s.name : p.name;
                        const pace = tab === "Traffic" ? speed(p, i) : null;
                        const done = close ? s.progress : completion(p);
                        const title = p.report
                          ? name + " · " + (close ? s.lanes : p.report.progress)
                          : "Sample: " + name + " · " + (pace === null ? done + "%" : pace + " km/h");
                        const style = { ...coords(point), "--pin": color(p, i) } as CSSProperties;
                        return (
                          <button
                            key={p.id + i}
                            className={
                              "pin" +
                              (hover === p.id ? " hot" : "") +
                              (p.report ? "" : " sample") +
                              (p.id === "BRT-01" && !close ? " raised" : "")
                            }
                            style={style}
                            aria-label={title}
                            onMouseEnter={() => setHover(p.id)}
                            onMouseLeave={() => setHover("")}
                            onClick={() => inspect(p, close ? i : undefined)}
                          >
                            {pace !== null ? (
                              <strong>{pace}</strong>
                            ) : (
                              <Icon size={17} strokeWidth={2.5} />
                            )}
                            <span className="map-tip">{title}</span>
                          </button>
                        );
                      }),
                    )}
                    {!visible.length && (
                      <button
                        className="map-reset"
                        onClick={() => {
                          hide([]);
                          filter("All districts");
                        }}
                      >
                        Show all projects
                      </button>
                    )}
                  </>
                ) : (
                  complaints
                    .filter((t) => t.status !== "Resolved")
                    .map((t) => (
                      <button
                        key={t.id}
                        className={"pin" + (t.sample ? " sample" : "")}
                        aria-label={(t.sample ? "Sample " : "Your report ") + t.id + " " + t.category}
                        onClick={() => showTicket(t.id)}
                        style={{ ...coords(t.point), "--pin": issueColors[t.severity] } as CSSProperties}
                      >
                        <MapPin size={17} />
                        <span className="map-tip">
                          {t.sample ? "Sample" : "Yours"}: {t.category} · {t.location}
                        </span>
                      </button>
                    ))
                )}
              </>
            );
          }}
        </MapSurface>
        <div className="map-tabs">
          {(Object.keys(tabs) as Tab[]).map((t) => {
            const Icon = tabs[t];
            return (
              <button key={t} aria-pressed={tab === t} onClick={() => setTab(t)}>
                <Icon size={15} />
                {t}
              </button>
            );
          })}
        </div>
        <div className="map-legend">
          {Object.entries(legend).map(([label, c]) => (
            <span key={label}>
              <i style={{ background: c }} />
              {label}
            </span>
          ))}
          {tab !== "Complaints" && (
            <span>
              <i style={{ background: conditions["Two-way"].color }} />
              Two-way side
            </span>
          )}
          <span>
            <i className="dashed" />
            Sample
          </span>
        </div>
      </div>
    </section>
  );
}

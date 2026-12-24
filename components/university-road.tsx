"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  ArrowUpRight,
  CalendarClock,
  Check,
  Footprints,
  HardHat,
  Info,
  Link2,
  MapPin,
  MessageSquareWarning,
  Newspaper,
  Route,
  TrafficCone,
  TriangleAlert,
  X,
} from "lucide-react";
import {
  conditions,
  corridorEnd,
  daysBetween,
  landmarks,
  lanes,
  latestReport,
  middle,
  onCorridor,
  spots,
  stretches,
  trip as plan,
  workById,
  workKinds,
  workPoint,
  works,
  type Condition,
  type Source,
  type Work,
  type WorkKind,
} from "@/data/corridor";
import { placeName, type Point } from "@/data/projects";
import type { Span } from "@/lib/camera";
import { useCity } from "./context";
import { conditionIcons, Landmarks, Lanes, SpotPins, workIcons } from "./corridor-map";
import { MapSurface } from "./map-surface";
import { Headlines } from "./news";
import { dayMonth, Selector } from "./ui";

/** Every report the page relies on, newest first. */
const reports = [...new Map(works.flatMap((w) => w.sources).map((s) => [s.url, s])).values()].sort(
  (a, b) => b.date.localeCompare(a.date),
);
const whole: { focus: Point; span: Span } = { focus: [67.0985, 24.9065], span: [0.143, 0.088] };
/** Map view that fits one entry: its full stretch, or street level for a single spot. */
function view(w?: Work) {
  if (!w) return whole;
  if (!w.sides) return { focus: workPoint(w), span: [0.0085, 0.006] as Span };
  const path = lanes.filter((l) => l.work === w.id).flatMap((l) => l.path);
  const xs = path.map((p) => p[0]),
    ys = path.map((p) => p[1]);
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  return {
    focus: [(x0 + x1) / 2, (y0 + y1) / 2] as Point,
    span: [(x1 - x0) * 1.4, (y1 - y0) * 1.5] as Span,
  };
}
export function Mark({ value, text }: { value: Condition; text?: string }) {
  const Icon = conditionIcons[value];
  return (
    <span className={"condition is-" + value}>
      <Icon size={13} strokeWidth={2.6} />
      {text ?? conditions[value].label}
    </span>
  );
}
export function countdown(date: string, now: number) {
  const days = -daysBetween(date, now);
  if (days > 1) return days + " days left";
  if (days === 1) return "1 day left";
  if (days === 0) return "Due today";
  return "Passed " + -days + (days === -1 ? " day ago" : " days ago");
}
function Side({ label, value }: { label: string; value: Condition }) {
  return (
    <div>
      <small>{label}</small>
      <Mark value={value} />
      <span>{conditions[value].meaning}</span>
    </div>
  );
}
export function Sources({ list }: { list: Source[] }) {
  return (
    <ul className="sources">
      {list.map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noopener noreferrer">
            {s.title} <ArrowUpRight size={13} />
          </a>
          <small>
            {s.publisher}, {dayMonth(s.date)}
          </small>
        </li>
      ))}
    </ul>
  );
}
function Detail({ work: w, back }: { work: Work; back: () => void }) {
  const { report, started } = useCity();
  const [copied, copy] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);
  const age = started ? daysBetween(w.reported, started) : 0;
  const point = workPoint(w);
  return (
    <div className="work-detail">
      <div className="flex justify-between items-center">
        <button className="link" onClick={back}>
          <ArrowLeft /> All work sites
        </button>
        <button
          className="link"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(window.location.href);
              copy(true);
            } catch {}
          }}
        >
          {copied ? <Check /> : <Link2 />} {copied ? "Link copied" : "Copy link"}
        </button>
      </div>
      <h2 className="title" ref={heading} tabIndex={-1}>
        {w.name}
      </h2>
      {w.sides ? (
        <div className="sides">
          <Side label="Towards Safoora" value={w.sides.east} />
          <Side label="Towards Numaish" value={w.sides.west} />
        </div>
      ) : (
        <Mark value={w.condition} />
      )}
      <p className="lead">{w.summary}</p>
      {w.deadline && (
        <div className="deadline">
          <CalendarClock size={19} />
          <div>
            <strong>
              {w.deadline.label}: due {dayMonth(w.deadline.date)}
              {started > 0 && <span> · {countdown(w.deadline.date, started)}</span>}
            </strong>
            <p>{w.deadline.note}</p>
          </div>
        </div>
      )}
      <button
        className="primary"
        onClick={() => report({ point, location: placeName(point), category: undefined })}
      >
        <MessageSquareWarning size={17} /> Report a problem here
      </button>
      <h3>
        <Route size={16} /> If you are driving
      </h3>
      <ul>
        {w.drivers.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      {w.walkers && (
        <>
          <h3>
            <Footprints size={16} /> If you are walking
          </h3>
          <p>{w.walkers}</p>
        </>
      )}
      <h3>
        <HardHat size={16} /> What is being built
      </h3>
      <ul>
        {w.work.map((d) => (
          <li key={d}>{d}</li>
        ))}
      </ul>
      <dl className="facts">
        <dt>Progress</dt>
        <dd>{w.progress}</dd>
        <dt>Builder</dt>
        <dd>{w.builder}</dd>
        <dt>Last reported</dt>
        <dd>{dayMonth(w.reported)}</dd>
      </dl>
      {age > 45 && (
        <p className="aside">
          <TriangleAlert size={15} /> The newest report is {age} days old. Conditions may have changed.
        </p>
      )}
      {w.approximate && (
        <p className="aside">
          <Info size={15} /> {w.approximate}
        </p>
      )}
      <h3>Sources</h3>
      <Sources list={w.sources} />
    </div>
  );
}
function WorkRow({ work: w, open }: { work: Work; open: (id: string) => void }) {
  const Icon = workIcons[w.id];
  const closed = w.sides && (w.sides.east === "Closed" || w.sides.west === "Closed");
  return (
    <button className="work-row" onClick={() => open(w.id)}>
      <span className={"tint is-" + w.condition}>
        <Icon size={18} />
      </span>
      <div>
        <h3>{w.name}</h3>
        <p>{w.summary}</p>
        <Mark value={w.condition} text={closed ? "One side closed" : undefined} />
      </div>
      <ArrowRight size={16} />
    </button>
  );
}
/** The whole road as a straight line, readable without the map. */
function Strip({ open, selected }: { open: (id: string) => void; selected?: string }) {
  const left = (m: number) => (m / corridorEnd) * 100 + "%";
  return (
    <section className="panel strip-panel" aria-labelledby="strip">
      <div className="panel-head">
        <h2 id="strip">
          <Route className="accent" /> Road at a glance
        </h2>
        <small>{(corridorEnd / 1000).toFixed(1)} km, Numaish to Safoora</small>
      </div>
      <div
        className="strip-scroll"
        tabIndex={0}
        role="group"
        aria-label="Road diagram, scrolls sideways"
      >
        <div className="strip">
          {(["east", "west"] as const).map((side) => (
            <div key={side} className="strip-row">
              <small>{side === "east" ? "Towards Safoora →" : "← Towards Numaish"}</small>
              <div>
                {stretches.map((w) => (
                  <button
                    key={w.id}
                    className={"is-" + w.sides![side]}
                    aria-pressed={selected === w.id}
                    aria-label={w.name + ", " + conditions[w.sides![side]].meaning}
                    style={{ left: left(w.span[0]), width: left(w.span[1] - w.span[0]) }}
                    onClick={() => open(w.id)}
                  >
                    {conditions[w.sides![side]].label}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <ol className="ticks">
            {landmarks.map((l, i) => (
              <li key={l.name} style={{ left: left(l.at) }} className={i % 2 ? "low" : ""}>
                {l.name
                  .replace("Karachi University", "KU")
                  .replace(/ (Chowrangi|Mosque|University|Islamic Centre)$/, "")}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
function TripCheck({ open }: { open: (id: string) => void }) {
  const names = landmarks.map((l) => l.name);
  const [from, setFrom] = useState("Numaish Chowrangi");
  const [to, setTo] = useState("Karachi University");
  const at = (name: string) => landmarks.find((l) => l.name === name)!.at;
  const found = from === to ? [] : plan(at(from), at(to));
  const closed = found.filter((f) => f.condition === "Closed" && f.work.sides).length;
  return (
    <section className="panel" aria-labelledby="trip">
      <div className="panel-head">
        <h2 id="trip">
          <TrafficCone className="accent" /> Check my trip
        </h2>
      </div>
      <div className="trip-body">
        <div className="trip-form">
          <label>
            From
            <Selector label="From" value={from} options={names} onChange={setFrom} />
          </label>
          <button
            className="icon-btn"
            aria-label="Swap start and destination"
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
          >
            <ArrowLeftRight />
          </button>
          <label>
            To
            <Selector label="To" value={to} options={names} onChange={setTo} />
          </label>
        </div>
        <p aria-live="polite" className="trip-result">
          {from === to
            ? "Choose two different places."
            : closed
              ? "Your side of the road is closed on part of this trip. Follow the diversion."
              : found.length
                ? "No closure is reported on your side. Expect construction."
                : "No reported works on this trip."}
        </p>
        <ol className="trip-steps">
          {found.map(({ work: w, condition }) => (
            <li key={w.id} className={"is-" + condition}>
              <button onClick={() => open(w.id)}>
                <h3>{w.name}</h3>
                <Mark value={condition} />
              </button>
              <p>{condition === "Two-way" ? w.drivers[1] : w.drivers[0]}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
export function UniversityRoad() {
  const { complaints, showTicket, report } = useCity();
  const [selected, select] = useState<string>();
  const [kind, setKind] = useState<WorkKind | "All">("All");
  const [trips, fly] = useState(0);
  const [pressed, press] = useState<Point>();
  const panel = useRef<HTMLDivElement>(null);
  const map = useRef<HTMLElement>(null);
  const work = selected ? workById(selected) : undefined;
  const shown = useCallback((w: Work) => kind === "All" || w.kinds.includes(kind), [kind]);

  const open = useCallback((id?: string, scroll = false) => {
    select(id);
    press(undefined);
    fly((n) => n + 1);
    panel.current?.scrollTo({ top: 0 });
    window.history.replaceState(null, "", id ? "#" + id : window.location.pathname);
    if (scroll) map.current?.scrollIntoView({ block: "start", behavior: "smooth" });
  }, []);
  useEffect(() => {
    const read = () => {
      const id = window.location.hash.slice(1);
      select(workById(id)?.id);
      fly((n) => n + 1);
    };
    const jump = (e: Event) => open((e as CustomEvent<string>).detail, true);
    const frame = requestAnimationFrame(read);
    window.addEventListener("hashchange", read);
    window.addEventListener("popstate", read);
    window.addEventListener("kp-work", jump);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("hashchange", read);
      window.removeEventListener("popstate", read);
      window.removeEventListener("kp-work", jump);
    };
  }, [open]);

  const mine = complaints.filter((c) => !c.sample && c.status !== "Resolved" && onCorridor(c.point));
  const listed = [...stretches, ...spots]
    .filter(shown)
    .sort(
      (a, b) =>
        Number(b.condition === "Closed") - Number(a.condition === "Closed") ||
        (a.condition === "Closed" ? Number(!!b.sides) - Number(!!a.sides) : 0) ||
        middle(a) - middle(b),
    );
  const { focus, span } = view(work);
  const spot = pressed && onCorridor(pressed);
  return (
    <div className="stack">
      <div className="page-title">
        <div>
          <h1>University Road</h1>
          <p>
            Where the road is dug up, which side is closed, and who is responsible. Taken from published
            reports, newest {dayMonth(latestReport)}.
          </p>
        </div>
        <button className="primary" onClick={() => report({ location: "Hassan Square" })}>
          <MessageSquareWarning size={17} /> Report a problem
        </button>
      </div>
      <div className="chips" role="group" aria-label="Type of work">
        {(["All", ...workKinds] as const).map((k) => (
          <button
            key={k}
            className="chip"
            aria-pressed={kind === k}
            onClick={() => {
              setKind(k);
              open(undefined);
            }}
          >
            {k}
            <b>{k === "All" ? works.length : works.filter((w) => w.kinds.includes(k)).length}</b>
          </button>
        ))}
      </div>
      <div className="corridor-grid">
        <section className="panel corridor-map" ref={map} aria-label="University Road map">
          <div className="map-view">
            <MapSurface focus={focus} span={span} tilt={0} trip={trips} onPress={press}>
              {(project, camera) => (
                <>
                  <Lanes
                    project={project}
                    camera={camera}
                    select={open}
                    selected={selected}
                    shown={shown}
                  />
                  <Landmarks project={project} camera={camera} />
                  <SpotPins project={project} select={open} selected={selected} shown={shown} />
                  {mine.map((c) => {
                    const [left, top] = project(c.point);
                    return (
                      <button
                        key={c.id}
                        className="pin mine"
                        style={{ left, top }}
                        aria-label={"Your report " + c.id + ", " + c.category}
                        onClick={() => showTicket(c.id)}
                      >
                        <MessageSquareWarning size={15} />
                        <span className="map-tip">Your report: {c.category}</span>
                      </button>
                    );
                  })}
                  {pressed &&
                    (() => {
                      const [left, top] = project(pressed);
                      return (
                        <MapPin className="pick-pin" size={34} fill="#529dff" style={{ left, top }} />
                      );
                    })()}
                </>
              )}
            </MapSurface>
            <div className="map-legend">
              {(Object.keys(conditions) as Condition[]).map((c) => (
                <span key={c} title={conditions[c].meaning}>
                  <i className={"swatch is-" + c} />
                  {conditions[c].label}
                </span>
              ))}
            </div>
            {pressed ? (
              <div className="press-card" role="status">
                <div>
                  <strong>{placeName(pressed)}</strong>
                  <small>
                    {spot?.stretch ? spot.stretch.name : "Off University Road"} · {pressed[1].toFixed(5)}
                    , {pressed[0].toFixed(5)}
                  </small>
                </div>
                <button
                  className="primary"
                  onClick={() => report({ point: pressed, location: placeName(pressed) })}
                >
                  Report here
                </button>
                <button
                  className="icon-btn small"
                  aria-label="Remove pin"
                  onClick={() => press(undefined)}
                >
                  <X />
                </button>
              </div>
            ) : (
              <span className="map-hint">
                Tap a road for details, or anywhere to report a problem there
              </span>
            )}
          </div>
        </section>
        <section className="panel work-panel" ref={panel} aria-label="Work sites">
          {work ? (
            <Detail key={work.id} work={work} back={() => open(undefined)} />
          ) : (
            listed.map((w) => <WorkRow key={w.id} work={w} open={open} />)
          )}
        </section>
      </div>
      <Strip open={(id) => open(id, true)} selected={selected} />
      <div className="halves">
        <TripCheck open={(id) => open(id, true)} />
        <section className="panel" aria-labelledby="road-news">
          <div className="panel-head">
            <h2 id="road-news">
              <Newspaper className="accent" /> University Road in the news
            </h2>
          </div>
          <Headlines
            limit={6}
            only={(n) => n.corridor}
            empty="No headline in the last 7 days names University Road."
          />
          <div className="work-detail">
            <h3>Latest reports behind this page</h3>
            <Sources list={reports.slice(0, 8)} />
          </div>
        </section>
      </div>
    </div>
  );
}

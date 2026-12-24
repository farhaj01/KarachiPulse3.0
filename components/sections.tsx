"use client";
import { useState } from "react";
import {
  Search,
  ArrowUpRight,
  Landmark,
  BusFront,
  Waves,
  Construction,
  Droplets,
  Route,
} from "lucide-react";
import { type Project, colors, projects, districts, projectById } from "@/data/projects";
import { congestion, initiatives, milestones } from "@/data/feed";
import { stretches } from "@/data/corridor";
import { useCity } from "./context";
import { CityMap } from "./city-map";
import { Empty, SampleTag, Selector } from "./ui";
import { Mark } from "./university-road";
import { ProjectRow } from "./overview";
import { DailyFeed } from "./news";

export function Projects() {
  const [district, setDistrict] = useState("All districts");
  const [status, setStatus] = useState("All statuses");
  const [query, search] = useState("");
  const { inspect } = useCity();
  const matching = (p: Project) =>
    [p.id, p.name, p.scope, p.agency, ...p.segments.map((s) => s.name)]
      .join(" ")
      .toLowerCase()
      .includes(query.trim().toLowerCase());
  const filtered = projects.filter(
    (p) =>
      matching(p) &&
      (district === "All districts" || district === p.district) &&
      (status === "All statuses" || status === p.status),
  );
  return (
    <div className="stack">
      <div className="page-title">
        <div>
          <h1>Infrastructure Projects</h1>
          <p>
            University Road and the Green Line extension come from published reports. The other projects
            are samples with made-up figures.
          </p>
        </div>
      </div>
      <div className="panel filters">
        <label className="search">
          <Search size={18} />
          <input
            type="search"
            aria-label="Search projects"
            placeholder="Search projects, segments or agencies"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <Selector
          label="District"
          value={district}
          onChange={setDistrict}
          options={["All districts", ...districts]}
        />
        <Selector
          label="Status"
          value={status}
          onChange={setStatus}
          options={["All statuses", ...Object.keys(colors)]}
        />
      </div>
      <div className="directory">
        {filtered.map((p) => (
          <article key={p.id} className="panel">
            <div className="flex justify-between items-center">
              <span className="badge" style={{ color: colors[p.status] }}>
                {p.status}
              </span>
              <small>District {p.district}</small>
            </div>
            <ProjectRow project={p} />
            <div className="segments">
              {p.segments.map((s, i) => (
                <button key={s.name} onClick={() => inspect(p, i)}>
                  {s.name}
                  {s.progress !== null && <b>{s.progress}%</b>}
                </button>
              ))}
            </div>
          </article>
        ))}
      </div>
      {!filtered.length && (
        <Empty
          reset={() => {
            search("");
            setDistrict("All districts");
            setStatus("All statuses");
          }}
        />
      )}
    </div>
  );
}
export function Traffic() {
  const { traffic, inspect, showWork } = useCity();
  const [filter, setFilter] = useState("All traffic");
  return (
    <div className="stack">
      <div className="page-title">
        <div>
          <h1>Traffic & News</h1>
          <p>
            Today’s Karachi headlines on traffic, roadworks, safety, power and weather, straight from
            local publishers.
          </p>
        </div>
      </div>
      <DailyFeed />
      <div className="main-grid traffic-grid">
        <CityMap initial="Traffic" />
        <section className="panel route-panel">
          <div className="panel-head">
            <h2>
              <Route className="accent" />
              Road conditions
            </h2>
          </div>
          <div className="road-now">
            <h3>University Road, from reports</h3>
            {stretches.map((w) => (
              <button key={w.id} onClick={() => showWork(w.id)}>
                {w.name}
                <Mark
                  value={w.condition}
                  text={w.sides?.east === "Closed" ? "NIPA-bound closed" : undefined}
                />
              </button>
            ))}
          </div>
          <div className="route-head">
            <h3>
              Other roads <SampleTag />
            </h3>
            <Selector
              label="Traffic level"
              value={filter}
              options={["All traffic", "Heavy", "Moderate", "Clear"]}
              onChange={setFilter}
            />
          </div>
          <div className="route-list">
            {traffic
              .filter((t) => filter === "All traffic" || congestion(t.speed) === filter)
              .map((t) => {
                const p = projectById(t.id),
                  s = p.segments[t.segment];
                return (
                  <button key={s.name} onClick={() => inspect(p, t.segment)}>
                    <div>
                      <h3>{s.name}</h3>
                      <small>{s.lanes}</small>
                      {s.diversion !== "No diversion" && <p>{s.diversion}</p>}
                    </div>
                    <div className={"speed " + congestion(t.speed)}>
                      {t.speed} km/h<small>{congestion(t.speed)}</small>
                    </div>
                  </button>
                );
              })}
          </div>
        </section>
      </div>
    </div>
  );
}
export function Leadership() {
  const { inspect } = useCity();
  return (
    <div className="stack leadership">
      <div className="page-title">
        <div>
          <h1>Leadership & Initiatives</h1>
          <p>
            Dated milestones link to the news report behind them. Programs marked Sample are made up.
          </p>
        </div>
      </div>
      <h2>
        <Landmark className="accent" />
        Government of Sindh initiatives
      </h2>
      <div className="initiatives">
        {initiatives.map(([title, description, project, segment], i) => {
          const Icon = [BusFront, Waves, Construction, Droplets][i],
            p = projectById(project);
          return (
            <button key={title} className="panel" onClick={() => inspect(p, segment)}>
              <span className="tint accent">
                <Icon size={22} />
              </span>
              <h3>
                {title} {!p.report && <SampleTag />}
              </h3>
              <p>{description}</p>
              <span className="link">
                {p.name}
                <ArrowUpRight />
              </span>
            </button>
          );
        })}
      </div>
      <section className="panel mayor">
        <div>
          <span className="eyebrow">Mayor of Karachi</span>
          <h2 className="title">Barrister Murtaza Wahab</h2>
          <p>Karachi Metropolitan Corporation</p>
          <p className="mt-4">
            Recent openings and announcements on the Red Line along University Road, by the city and the
            Sindh government.
          </p>
        </div>
        <ol>
          {milestones.map(({ date, title, detail, source, url }) => (
            <li key={title}>
              <small>{date}</small>
              <h3>{title}</h3>
              <p>{detail}</p>
              <a className="link" href={url} target="_blank" rel="noopener noreferrer">
                {source}
                <ArrowUpRight />
              </a>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

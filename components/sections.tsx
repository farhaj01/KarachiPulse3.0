"use client";
import { useState } from "react";
import {
  Search,
  ArrowRight,
  ArrowUpRight,
  Landmark,
  BusFront,
  Waves,
  Construction,
  Droplets,
  Radio,
  Route,
} from "lucide-react";
import { type Project, colors, projects, districts, projectById } from "@/data/projects";
import { categories, congestion, initiatives, milestones } from "@/data/feed";
import { useCity } from "./context";
import { CityMap } from "./city-map";
import { Empty, Selector } from "./ui";
import { ProjectRow } from "./overview";
import { News } from "./news";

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
            Track {projects.length} project areas across Karachi’s seven districts. All progress figures
            are simulated.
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
                  <b>{s.progress}%</b>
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
  const { traffic, inspect } = useCity();
  const [category, setCategory] = useState("All");
  const [filter, setFilter] = useState("All traffic");
  return (
    <div className="stack">
      <div className="page-title">
        <div>
          <h1>Traffic & News</h1>
          <p>
            Simulated speeds refresh every 15 seconds. These sample advisories are for demonstration
            only.
          </p>
        </div>
      </div>
      <div className="main-grid traffic-grid">
        <CityMap initial="Traffic" />
        <section className="panel route-panel">
          <div className="panel-head">
            <h2>
              <Route className="accent" />
              Traffic flow
            </h2>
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
      <section className="panel">
        <div className="panel-head">
          <h2>
            <Radio className="accent" />
            City Advisories
          </h2>
          <Selector
            label="Advisory category"
            value={category}
            options={["All", ...categories]}
            onChange={setCategory}
          />
        </div>
        <News category={category} />
      </section>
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
            Illustrative milestones and outcomes for Karachi’s civic programs. This tracker is a
            demonstration.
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
              <h3>{title}</h3>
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
            KMC field activity, public space improvements and maintenance work by project area.
          </p>
        </div>
        <ol>
          {milestones.map(([date, title, description, project, segment]) => (
            <li key={title}>
              <small>{date}</small>
              <h3>{title}</h3>
              <p>{description}</p>
              <button className="link" onClick={() => inspect(projectById(project), segment)}>
                {projectById(project).segments[segment].name}
                <ArrowRight />
              </button>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

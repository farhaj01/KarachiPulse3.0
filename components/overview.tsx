"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  CalendarClock,
  ChevronRight,
  ClipboardList,
  MessageSquareWarning,
  Newspaper,
  TrafficCone,
} from "lucide-react";
import { colors, completion, projects, type Project } from "@/data/projects";
import { daysBetween, workById } from "@/data/corridor";
import { useCity } from "./context";
import { Progress, SampleTag } from "./ui";
import { CityMap } from "./city-map";
import { Headlines } from "./news";
const Analytics = dynamic(() => import("./analytics"), {
  ssr: false,
  loading: () => <div className="skeleton h-80" />,
});

function Metrics() {
  const { complaints, news, started, showWork } = useCity();
  const pipeline = workById("hassan-nipa")!;
  const days = started ? -daysBetween(pipeline.deadline!.date, started) : null;
  const mine = complaints.filter((c) => !c.sample && c.status !== "Resolved");
  const unsent = mine.filter((c) => !c.contacts?.some((x) => x.channel !== "Copied")).length;
  const items = news.feed?.items ?? [];
  const now = Math.max(started, news.feed ? Date.parse(news.feed.fetched) : 0);
  const today = items.filter((n) => now - Date.parse(n.published) < 86400000);
  const count = (topic: string) => today.filter((n) => n.topic === topic).length;
  return (
    <section className="metrics" aria-label="City overview">
      <button className="panel metric" onClick={() => showWork(pipeline.id)}>
        <span className="metric-title">
          <span className="tint" style={{ color: "var(--red)" }}>
            <TrafficCone size={20} />
          </span>
          University Road
        </span>
        <span className="number">Closed</span>
        <span className="metric-note">Hassan Square to NIPA, NIPA-bound side</span>
      </button>
      <button className="panel metric" onClick={() => showWork(pipeline.id)}>
        <span className="metric-title">
          <span className="tint" style={{ color: "var(--amber)" }}>
            <CalendarClock size={20} />
          </span>
          Pipeline deadline
        </span>
        <span className="number">
          {days === null ? "…" : Math.abs(days)}
          <small>
            {days !== null && (days < 0 ? "days overdue" : days === 1 ? "day left" : "days left")}
          </small>
        </span>
        <span className="metric-note">Due 31 December. Reported as unlikely to be met</span>
      </button>
      <Link className="panel metric" href="/traffic">
        <span className="metric-title">
          <span className="tint" style={{ color: "var(--blue)" }}>
            <Newspaper size={20} />
          </span>
          News, last 24 hours
        </span>
        <span className="number">{news.feed ? today.length : news.status === "failed" ? "–" : "…"}</span>
        <span className="metric-note">
          {news.feed
            ? count("Traffic") +
              count("Roadworks") +
              " traffic and roads, " +
              count("Safety") +
              " safety"
            : news.status === "failed"
              ? "Could not be loaded"
              : "Loading"}
        </span>
      </Link>
      <Link className="panel metric" href="/complaints">
        <span className="metric-title">
          <span className="tint" style={{ color: "var(--green)" }}>
            <MessageSquareWarning size={20} />
          </span>
          Your open reports
        </span>
        <span className="number">{mine.length}</span>
        <span className="metric-note">
          {!mine.length
            ? "Report a problem to start one"
            : unsent
              ? unsent + " not sent to anyone yet"
              : "Contact started for all of them"}
        </span>
      </Link>
    </section>
  );
}
export function ProjectRow({ project: p }: { project: Project }) {
  const { inspect } = useCity();
  const progress = completion(p);
  const color = colors[p.status];
  return (
    <button className="project-row" onClick={() => inspect(p)}>
      <Image
        src={"/images/" + p.image + ".webp"}
        width="80"
        height="72"
        alt=""
        loading="eager"
        unoptimized
      />
      <div className="project-info">
        <h3>
          {p.name} {!p.report && <SampleTag />}
        </h3>
        <p>{p.scope}</p>
        <div className="project-meter">
          {progress === null ? (
            <b style={{ color }}>{p.report?.progress}</b>
          ) : (
            <>
              <Progress value={progress} color={color} />
              <b style={{ color }}>{progress}%</b>
            </>
          )}
        </div>
      </div>
      <ChevronRight className="row-arrow" size={16} />
    </button>
  );
}
export function Overview() {
  return (
    <div className="stack">
      <h1 className="sr-only">Karachi city overview</h1>
      <Metrics />
      <div className="main-grid">
        <CityMap />
        <section className="panel tracker">
          <div className="panel-head">
            <h2>
              <ClipboardList className="accent" />
              Project Tracker
            </h2>
            <Link className="link" href="/projects">
              View all <ArrowRight />
            </Link>
          </div>
          <div className="project-rows">
            {projects.slice(0, 5).map((p) => (
              <ProjectRow key={p.id} project={p} />
            ))}
          </div>
        </section>
      </div>
      <div className="main-grid insights">
        <section className="panel">
          <div className="panel-head">
            <h2>
              <Newspaper className="accent" />
              Daily Halat
            </h2>
            <Link className="link" href="/traffic">
              All headlines <ArrowRight />
            </Link>
          </div>
          <Headlines limit={6} only={(n) => n.topic !== "City"} />
        </section>
        <Analytics />
      </div>
    </div>
  );
}

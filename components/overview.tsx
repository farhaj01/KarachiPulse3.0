"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import Image from "next/image";
import {
  ArrowRight,
  ArrowDownRight,
  ArrowUpRight,
  HardHat,
  ChartNoAxesCombined,
  CarFront,
  MessageSquareWarning,
  ClipboardList,
  Radio,
  ChevronRight,
} from "lucide-react";
import { active, average, colors, completion, overall, projects, type Project } from "@/data/projects";
import { useCity } from "./context";
import { Progress } from "./ui";
import { CityMap } from "./city-map";
import { News } from "./news";
const Analytics = dynamic(() => import("./analytics"), {
  ssr: false,
  loading: () => <div className="skeleton h-80" />,
});

function Sparkline({ path, color, id }: { path: string; color: string; id: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 120 56" preserveAspectRatio="none" className="spark">
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity=".33" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={path + " V56 H0 Z"} fill={"url(#" + id + ")"} />
      <path
        d={path}
        fill="none"
        stroke={color}
        strokeWidth={2.1}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}
function Metrics() {
  const { traffic, complaints } = useCity();
  const speed = average(traffic.map((t) => t.speed));
  const open = complaints.filter((c) => c.status !== "Resolved").length;
  const stats = [
    {
      label: "Active Projects",
      value: active.length,
      Icon: HardHat,
      color: "var(--blue)",
      change: 2,
      time: "this month",
      path: "M0 43 Q5 42 10 38 T21 36 T33 30 T46 29 T59 22 T71 20 T83 14 T96 15 T110 10 T120 4",
    },
    {
      label: "Overall Progress",
      value: overall + "%",
      Icon: ChartNoAxesCombined,
      color: "var(--green)",
      change: 4,
      unit: "%",
      time: "this month",
      path: "M0 46 C10 45 10 33 20 35 S30 41 38 30 S51 32 60 24 S68 14 77 17 S87 22 97 12 S112 14 120 3",
    },
    {
      label: "Avg. Traffic Speed",
      value: speed,
      suffix: "km/h",
      Icon: CarFront,
      color: "var(--amber)",
      change: speed - 32,
      unit: " km/h",
      time: "vs yesterday",
      path: "M0 37 Q5 39 12 28 T24 25 T36 22 T49 14 T63 27 T76 21 T89 19 T101 33 T111 30 T120 26",
    },
    {
      label: "Open Complaints",
      value: open,
      Icon: MessageSquareWarning,
      color: "var(--red)",
      change: open - 15,
      time: "vs yesterday",
      path: "M0 21 Q6 25 12 16 T24 14 T36 29 T50 24 T61 25 T74 36 T88 31 T100 34 T110 37 T120 43",
    },
  ];
  return (
    <section className="metrics" aria-label="City overview">
      {stats.map(({ Icon, color, label, value, suffix, change, time, path, unit }, i) => {
        const Trend = change < 0 ? ArrowDownRight : ArrowUpRight;
        return (
          <article className="panel metric" key={label}>
            <div className="metric-title">
              <span className="tint" style={{ color }}>
                <Icon size={20} />
              </span>
              {label}
            </div>
            <div className="number">
              {value}
              {suffix && <small>{suffix}</small>}
            </div>
            <div className="metric-note">
              <strong
                style={{ color: (i === 3 ? change > 0 : change < 0) ? "var(--red)" : "var(--green)" }}
              >
                <Trend size={15} />
                {Math.abs(change)}
                {unit}
              </strong>
              {time}
            </div>
            <Sparkline id={"line-" + i} path={path} color={color} />
          </article>
        );
      })}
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
        <h3>{p.name}</h3>
        <p>{p.scope}</p>
        <div className="project-meter">
          <Progress value={progress} color={color} />
          <b style={{ color }}>{progress}%</b>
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
        <Analytics />
        <section className="panel">
          <div className="panel-head">
            <h2>
              <Radio className="accent" />
              City Advisories
            </h2>
            <Link className="link" href="/traffic">
              View all <ArrowRight />
            </Link>
          </div>
          <News limit={4} />
        </section>
      </div>
    </div>
  );
}

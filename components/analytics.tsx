"use client";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Tooltip,
  XAxis,
  YAxis,
  ResponsiveContainer,
} from "recharts";
import { ChartColumn, Waves } from "lucide-react";
import { average, districts, samples } from "@/data/projects";
import { drainage, monthly } from "@/data/feed";
import { useState } from "react";
import { Progress, SampleTag } from "./ui";

const districtData = districts
  .filter((name) => samples.some((p) => p.district === name))
  .map((name) => ({
    name,
    completion: average(
      samples.filter((p) => p.district === name).flatMap((p) => p.segments.map((s) => s.progress)),
    ),
  }));
const style = {
  background: "var(--surface)",
  border: "1px solid var(--border)",
  borderRadius: 10,
  fontSize: 13,
};
const tick = { fontSize: 11, fill: "var(--muted)" };
const views = ["Districts", "Monthly", "Drainage"];
export default function Analytics() {
  const [view, setView] = useState("Districts");
  return (
    <section className="panel analytics">
      <div className="panel-head">
        <h2>
          <ChartColumn className="accent" />
          City Progress <SampleTag />
        </h2>
        <div className="segmented">
          {views.map((v) => (
            <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>
              {v}
            </button>
          ))}
        </div>
      </div>
      <div className="chart-body">
        {view === "Districts" && (
          <>
            <p>Average completion by district</p>
            <ResponsiveContainer width="100%" height={247}>
              <BarChart data={districtData} margin={{ top: 10, left: 0, right: 5, bottom: 20 }}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis
                  dataKey="name"
                  tickLine={false}
                  axisLine={false}
                  tick={tick}
                  angle={-27}
                  dy={10}
                  textAnchor="end"
                  interval={0}
                />
                <YAxis
                  width={40}
                  tick={tick}
                  tickLine={false}
                  axisLine={false}
                  unit="%"
                  domain={[0, 100]}
                />
                <Tooltip contentStyle={style} cursor={{ fill: "var(--hover)" }} />
                <Bar
                  isAnimationActive={false}
                  name="Completion"
                  dataKey="completion"
                  unit="%"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={44}
                >
                  {districtData.map((d) => (
                    <Cell key={d.name} fill={d.completion === 100 ? "var(--green)" : "var(--blue)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </>
        )}
        {view === "Monthly" && (
          <>
            <p>
              <span className="blue">● Budget spent (PKR bn)</span>　
              <span className="accent">● Completion (%)</span>
            </p>
            <ResponsiveContainer width="100%" height={247}>
              <ComposedChart data={monthly}>
                <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                <XAxis dataKey="month" tick={tick} tickLine={false} axisLine={false} />
                <YAxis width={30} tick={tick} tickLine={false} axisLine={false} />
                <YAxis
                  yAxisId="percent"
                  orientation="right"
                  width={43}
                  unit="%"
                  domain={[0, 100]}
                  tick={tick}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={style} cursor={{ fill: "var(--hover)" }} />
                <Bar
                  isAnimationActive={false}
                  dataKey="budget"
                  name="Expenditure"
                  unit=" bn"
                  fill="var(--blue)"
                  radius={[5, 5, 0, 0]}
                  maxBarSize={40}
                />
                <Line
                  isAnimationActive={false}
                  dataKey="progress"
                  name="Completion"
                  unit="%"
                  yAxisId="percent"
                  stroke="var(--green)"
                  strokeWidth={3}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </>
        )}
        {view === "Drainage" && (
          <>
            <p className="flex items-center gap-2">
              <Waves size={18} /> Stormwater readiness
            </p>
            {drainage.map(([label, value]) => (
              <div className="my-5" key={label}>
                <div className="flex justify-between mb-1.5">
                  {label}
                  <b>{value}%</b>
                </div>
                <Progress value={value} />
              </div>
            ))}
          </>
        )}
      </div>
    </section>
  );
}

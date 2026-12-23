import { useState } from "react";
import {
  HardHat,
  ArrowRight,
  Check,
  CalendarDays,
  Building2,
  Hash,
  Route,
  TriangleAlert,
  MapPin,
  ChevronsLeftRight,
} from "lucide-react";
import { colors, completion, phases, type Project } from "@/data/projects";
import { congestion } from "@/data/feed";
import { useCity } from "./context";
import { Dialog, Progress } from "./ui";

function Comparison({ image }: { image: string }) {
  const [position, set] = useState(51);
  return (
    <div>
      <div
        className="compare"
        style={{
          backgroundImage: "url(/images/" + (image === "faisal" ? "bhutto" : "faisal") + ".webp)",
        }}
      >
        <div
          style={{
            backgroundImage: "url(/images/" + (image === "faisal" ? "jauhar" : image) + ".webp)",
            clipPath: "inset(0 " + (100 - position) + "% 0 0)",
          }}
        />
        <span>Before</span>
        <span>After</span>
        <i style={{ left: position + "%" }}>
          <ChevronsLeftRight size={25} />
        </i>
        <input
          aria-label="Before and after comparison"
          type="range"
          value={position}
          onChange={(e) => set(+e.target.value)}
        />
      </div>
      <small>Illustrative comparison · AI-generated images</small>
    </div>
  );
}
export function Inspection({
  project: p,
  initial = 0,
  close,
}: {
  project: Project;
  initial?: number;
  close: () => void;
}) {
  const { traffic, report } = useCity();
  const [index, select] = useState(initial);
  const s = p.segments[index];
  const speed = traffic.find((t) => t.id === p.id && t.segment === index)?.speed ?? s.speed;
  const color = colors[p.status];
  const phase = s.progress === 0 ? -1 : s.progress === 100 ? 5 : Math.floor(s.progress / 20);
  return (
    <Dialog drawer title="Project details" close={close}>
      <div className="dialog-body stack">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="badge" style={{ color }}>
              {p.status}
            </span>
            <small>District {p.district} · Simulated</small>
          </div>
          <h2 className="title">{p.name}</h2>
          <p>{p.scope}</p>
        </div>
        <div>
          <div className="flex justify-between items-center mb-2">
            <h3>Project completion</h3>
            <strong style={{ color }}>{completion(p)}%</strong>
          </div>
          <Progress value={completion(p)} color={color} />
        </div>
        <div>
          <h3 className="mb-3">Road segments</h3>
          <div className="segments">
            {p.segments.map((seg, i) => (
              <button key={seg.name} aria-pressed={index === i} onClick={() => select(i)}>
                <MapPin size={15} />
                {seg.name}
                <b>{seg.progress}%</b>
              </button>
            ))}
          </div>
        </div>
        <div>
          <div className="flex justify-between items-center mb-2">
            <h3>{s.name}</h3>
            <strong>{s.progress}%</strong>
          </div>
          <Progress value={s.progress} color={color} />
          <ol className="phases">
            {phases.map((step, i) => (
              <li key={step} className={i < phase ? "done" : i === phase ? "current" : ""}>
                <i>{i < phase ? <Check size={13} /> : i + 1}</i>
                {step}
                {i === phase && <span>Current phase</span>}
              </li>
            ))}
          </ol>
        </div>
        <div className="traffic-box">
          <h3>
            <Route size={17} />
            {congestion(speed)} traffic · {speed} km/h
          </h3>
          <p>{s.lanes}</p>
          {s.diversion !== "No diversion" && (
            <p>
              <TriangleAlert size={15} /> Diversion via {s.diversion}
            </p>
          )}
        </div>
        <dl className="facts">
          <dt>
            <CalendarDays />
            {s.progress === 100 ? "Completed" : "Estimated finish"}
          </dt>
          <dd>{s.eta}</dd>
          <dt>
            <Building2 />
            Executing agency
          </dt>
          <dd>{p.agency}</dd>
          <dt>
            <HardHat />
            Contractor
          </dt>
          <dd>{p.contractor}</dd>
          <dt>
            <Hash />
            Project ID
          </dt>
          <dd>KHI-{p.id}</dd>
        </dl>
        <Comparison image={p.image} />
        <button className="primary justify-center" onClick={() => report(s.name)}>
          Report an issue here <ArrowRight size={17} />
        </button>
      </div>
    </Dialog>
  );
}

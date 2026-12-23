"use client";
import { useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  ChevronUp,
  CircleCheck,
  Copy,
  Crosshair,
  MapPin,
  Plus,
  Search,
  X,
  ArrowRight,
  LoaderCircle,
} from "lucide-react";
import { useCity } from "./context";
import {
  agencies,
  issueTypes,
  stages,
  severities,
  type IssueType,
  type Complaint,
} from "@/data/complaints";
import { locations, type Point } from "@/data/projects";
import { type Severity } from "@/data/feed";
import { MapSurface } from "./map-surface";
import { inCity } from "@/lib/camera";
import { Badge, Dialog, Empty, Selector, datePKT, timePKT } from "./ui";

async function thumbnail(file: File) {
  if (!["image/jpeg", "image/webp", "image/png"].includes(file.type) || file.size > 8 * 1024 * 1024)
    throw Error("Choose a JPEG, PNG or WebP photo up to 8 MB.");
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 900 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw Error("Photo preview unavailable.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL("image/jpeg", 0.75);
}

export function ReportForm({ location, close }: { location?: string; close: () => void }) {
  const { submit, showTicket, storageError } = useCity();
  const initial = locations.find((l) => l.name === location) ?? locations[0];
  const [area, setArea] = useState(initial.name);
  const [point, setPin] = useState<Point>(initial.point);
  const [severity, setSeverity] = useState<Severity>("Moderate");
  const [category, setCategory] = useState<IssueType>(issueTypes[0]);
  const [description, describe] = useState("");
  const [error, setError] = useState("");
  const [photo, setPhoto] = useState<string>();
  const [loading, setLoading] = useState(false);
  const [locating, setLocating] = useState(false);
  const [gpsError, setGpsError] = useState("");
  const [id, setId] = useState("");
  const [copied, setCopied] = useState(false);
  const photoRequest = useRef(0);
  const locationRequest = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  function pick(p: Point, name?: string) {
    locationRequest.current++;
    setLocating(false);
    if (!inCity(p)) {
      setGpsError("Choose a pin in the Karachi service area.");
      return;
    }
    const dist = (q: Point) => (p[0] - q[0]) ** 2 + (p[1] - q[1]) ** 2;
    const nearest = locations.reduce((a, b) => (dist(a.point) < dist(b.point) ? a : b));
    setArea(name ?? (dist(nearest.point) < 0.0008 ? nearest.name : "Custom pin"));
    setGpsError("");
    setPin(p);
  }
  function gps() {
    if (!navigator.geolocation) {
      setGpsError("GPS unavailable. Place a pin on the map.");
      return;
    }
    const attempt = ++locationRequest.current;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (locationRequest.current === attempt) pick([coords.longitude, coords.latitude]);
      },
      () => {
        if (locationRequest.current === attempt) {
          setLocating(false);
          setGpsError("Location unavailable. Select an area or place a pin.");
        }
      },
      { timeout: 9000 },
    );
  }
  async function upload(file?: File) {
    if (!file) return;
    const token = ++photoRequest.current;
    setLoading(true);
    setError("");
    try {
      const src = await thumbnail(file);
      if (token === photoRequest.current) setPhoto(src);
    } catch {
      if (token === photoRequest.current)
        setError("Unable to load photo. Use a valid JPEG, PNG or WebP up to 8 MB.");
    } finally {
      if (token === photoRequest.current) setLoading(false);
    }
  }
  function send(e: FormEvent) {
    e.preventDefault();
    if (!description.trim() || loading || locating || gpsError) return;
    setId(submit({ category, location: area, description: description.trim(), severity, point, photo }));
  }
  if (id)
    return (
      <Dialog title="Issue reported" close={close}>
        <div className="dialog-body confirmation">
          <CircleCheck className="accent mx-auto" size={52} />
          <h2 className="title">Report submitted</h2>
          <p>Your tracking ID</p>
          <button
            className="copy-id"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(id);
                setCopied(true);
              } catch {
                setError("Select the ID to copy it manually.");
              }
            }}
          >
            {id} {copied ? <Check size={17} /> : <Copy size={17} />}
          </button>
          <small aria-live="polite">{copied ? "Copied" : error}</small>
          <p>
            Routed to <b>{agencies[category]}</b> in the demo.
          </p>
          <p>
            {storageError
              ? "Browser storage unavailable. This report will be lost on reload."
              : "Saved in this browser. No agency was contacted."}
          </p>
          <button className="primary mx-auto mt-6" onClick={() => showTicket(id)}>
            Track complaint <ArrowRight size={17} />
          </button>
        </div>
      </Dialog>
    );
  return (
    <Dialog title="Report an Issue" close={close}>
      <form className="dialog-body stack" onSubmit={send}>
        <p className="hint">
          Demo reports stay in this browser. Avoid personal details and identifiable photos.
        </p>
        <div className="field">
          <label htmlFor="type">Category</label>
          <select id="type" value={category} onChange={(e) => setCategory(e.target.value as IssueType)}>
            {issueTypes.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <small>
            Routes to <b className="accent">{agencies[category]}</b>
          </small>
        </div>
        <div className="field">
          <label htmlFor="area">Location</label>
          <div className="flex gap-2">
            <select
              id="area"
              className="flex-1 min-w-0"
              value={area}
              onChange={(e) => {
                const l = locations.find((l) => l.name === e.target.value);
                if (l) pick(l.point, l.name);
              }}
            >
              {area === "Custom pin" && <option>Custom pin</option>}
              {locations.map((l) => (
                <option key={l.name}>{l.name}</option>
              ))}
            </select>
            <button className="control" type="button" onClick={gps} disabled={locating}>
              {locating ? <LoaderCircle className="animate-spin" size={16} /> : <Crosshair size={16} />}{" "}
              Use GPS
            </button>
          </div>
          <div className="map-view picker" aria-label="Choose a location">
            <MapSurface focus={point} level={12.2} onPick={(p) => pick(p)}>
              {(project) => {
                const [left, top] = project(point);
                return <MapPin className="pick-pin" size={32} fill="#04956d" style={{ left, top }} />;
              }}
            </MapSurface>
          </div>
          <small>
            Tap map to move pin · {point[1].toFixed(5)}, {point[0].toFixed(5)}
          </small>
          {gpsError && (
            <p role="alert" className="error">
              {gpsError}{" "}
              <button type="button" className="link" onClick={() => setGpsError("")}>
                Keep previous pin
              </button>
            </p>
          )}
        </div>
        <fieldset className="field">
          <legend>Severity</legend>
          <div className="severity-choices">
            {severities.map((s) => (
              <button
                type="button"
                key={s}
                aria-pressed={severity === s}
                onClick={() => setSeverity(s)}
                className={"severity-" + s}
              >
                {s}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="field">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            required
            maxLength={1000}
            placeholder="Describe the issue and a nearby landmark…"
            value={description}
            onChange={(e) => describe(e.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="file">
            Photo <small>(optional)</small>
          </label>
          <input
            ref={fileInput}
            type="file"
            id="file"
            accept="image/png,image/jpeg,image/webp"
            hidden
            onChange={(e) => {
              upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <button
            className="dropzone"
            type="button"
            onClick={() => fileInput.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              upload(e.dataTransfer.files[0]);
            }}
          >
            {loading ? (
              <LoaderCircle className="animate-spin" />
            ) : photo ? (
              <div
                className="photo-preview"
                style={{ backgroundImage: "url(" + photo + ")" }}
                role="img"
                aria-label="Photo preview"
              />
            ) : (
              <>
                <Camera />
                Drop a photo here or browse<small>JPEG, PNG or WebP · up to 8 MB</small>
              </>
            )}
          </button>
          {photo && (
            <button className="link" type="button" onClick={() => setPhoto(undefined)}>
              <X />
              Remove photo
            </button>
          )}
          {error && (
            <p role="alert" className="error">
              {error}
            </p>
          )}
        </div>
        <button
          disabled={!description.trim() || loading || locating || !!gpsError}
          className="primary justify-center"
        >
          Submit report <ArrowRight size={17} />
        </button>
      </form>
    </Dialog>
  );
}

function Vote({ ticket: t }: { ticket: Complaint }) {
  const { voted, vote } = useCity();
  const selected = voted.includes(t.id);
  return (
    <button className="vote" aria-pressed={selected} onClick={() => vote(t.id)}>
      <ChevronUp size={17} /> I see this too <b>{t.votes + Number(selected)}</b>
    </button>
  );
}
export function Ticket({ ticket: t, close }: { ticket: Complaint; close: () => void }) {
  const { storageError } = useCity();
  return (
    <Dialog drawer title={t.id} close={close}>
      <div className="dialog-body stack">
        <div>
          <Badge value={t.severity} />
          <h2 className="title mt-3">{t.category}</h2>
          <p>
            {t.location} · {datePKT(new Date(t.created))} · {timePKT(new Date(t.created))} PKT
          </p>
        </div>
        <p className="break-words whitespace-pre-wrap">{t.description}</p>
        {t.photo && (
          <div
            role="img"
            aria-label="Submitted evidence"
            className="photo-preview"
            style={{ backgroundImage: "url(" + t.photo + ")" }}
          />
        )}
        <div className="map-view picker">
          <MapSurface focus={t.point} level={12.5}>
            {(project) => {
              const [left, top] = project(t.point);
              return <MapPin className="pick-pin" size={32} fill="#04956d" style={{ left, top }} />;
            }}
          </MapSurface>
        </div>
        <small>
          {t.point[1].toFixed(5)}, {t.point[0].toFixed(5)} · Simulated routing
        </small>
        <div>
          <h3>{agencies[t.category]}</h3>
          <ol className="phases">
            {stages.map((s, i) => (
              <li
                key={s}
                className={i < stages.indexOf(t.status) ? "done" : s === t.status ? "current" : ""}
              >
                <i>{i < stages.indexOf(t.status) ? <Check size={13} /> : i + 1}</i>
                {s}
              </li>
            ))}
          </ol>
        </div>
        <Vote ticket={t} />
        {storageError && (
          <p className="error">Local storage unavailable. Changes may be lost on reload.</p>
        )}
        <Link href="/complaints" className="link" onClick={close}>
          Complaint board <ArrowRight />
        </Link>
      </div>
    </Dialog>
  );
}
export function Complaints() {
  const { complaints, showTicket, report } = useCity();
  const [query, search] = useState("");
  const [stage, setStage] = useState("All statuses");
  const [category, setCategory] = useState("All categories");
  const [level, setLevel] = useState("All severities");
  const results = complaints.filter(
    (t) =>
      (stage === "All statuses" || stage === t.status) &&
      (category === "All categories" || category === t.category) &&
      (level === "All severities" || level === t.severity) &&
      [t.id, t.location, t.category, t.description]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  return (
    <div className="stack">
      <div className="page-title">
        <div>
          <h1>Complaint Tracker</h1>
          <p>
            Community reports and simulated agency routing. New reports are visible only in this browser.
          </p>
        </div>
        <button className="primary" onClick={() => report()}>
          <Plus size={17} />
          Report Issue
        </button>
      </div>
      <section className="panel">
        <div className="filters">
          <label className="search">
            <Search size={17} />
            <input
              type="search"
              aria-label="Search complaints"
              placeholder="Search by ticket ID or area"
              value={query}
              onChange={(e) => search(e.target.value)}
            />
          </label>
          <Selector
            label="Status"
            value={stage}
            options={["All statuses", ...stages]}
            onChange={setStage}
          />
          <Selector
            label="Category"
            value={category}
            options={["All categories", ...issueTypes]}
            onChange={setCategory}
          />
          <Selector
            label="Severity"
            value={level}
            options={["All severities", ...severities]}
            onChange={setLevel}
          />
        </div>
        {!results.length && (
          <Empty
            reset={() => {
              search("");
              setStage("All statuses");
              setCategory("All categories");
              setLevel("All severities");
            }}
          />
        )}
        {results.map((t) => (
          <article key={t.id} className="complaint">
            <button onClick={() => showTicket(t.id)}>
              <div>
                <b className="accent">{t.id}</b>
                <h3>{t.category}</h3>
                <small>
                  {t.location} · {datePKT(new Date(t.created))}
                </small>
              </div>
              <span className="agency">{agencies[t.category]}</span>
              <Badge value={t.severity} />
              <span className={"stage step-" + stages.indexOf(t.status)}>{t.status}</span>
            </button>
            <Vote ticket={t} />
          </article>
        ))}
      </section>
    </div>
  );
}

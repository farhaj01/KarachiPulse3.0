"use client";
import { useState } from "react";
import {
  ArrowUpRight,
  CloudRain,
  Eye,
  MapPin,
  Newspaper,
  RefreshCw,
  Search,
  Thermometer,
  TrafficCone,
  Wind,
} from "lucide-react";
import { useCity } from "./context";
import { Empty, topicIcons, datePKT, timePKT } from "./ui";
import { topics, type NewsItem, type Topic } from "@/lib/news";
import { onCorridor } from "@/data/corridor";

export function ago(date: string, now: number) {
  const minutes = Math.max(0, Math.round((now - Date.parse(date)) / 60000));
  if (minutes < 60) return minutes < 2 ? "Just now" : minutes + " min ago";
  const hours = Math.round(minutes / 60);
  return hours < 24 ? hours + " hr ago" : Math.round(hours / 24) + " d ago";
}
function Story({ item: n, now }: { item: NewsItem; now: number }) {
  const { showWork } = useCity();
  const Icon = topicIcons[n.topic];
  const work = n.place && onCorridor(n.place.point)?.stretch;
  return (
    <article className="story">
      <span className={"tint topic-" + n.topic}>
        <Icon size={18} />
      </span>
      <div>
        <a href={n.url} target="_blank" rel="noopener noreferrer">
          {n.title}
          <ArrowUpRight size={14} />
        </a>
        <small>
          {n.source} · {ago(n.published, now)}
          {n.place && (
            <>
              {" "}
              · <MapPin size={11} /> {n.place.name}
            </>
          )}
        </small>
        {work && (
          <button className="link" onClick={() => showWork(work.id)}>
            <TrafficCone /> See the works here
          </button>
        )}
      </div>
    </article>
  );
}
/** Headlines for a panel. Handles its own loading and failure states. */
export function Headlines({
  limit = 5,
  only,
  empty = "No recent headlines.",
}: {
  limit?: number;
  only?: (n: NewsItem) => boolean;
  empty?: string;
}) {
  const { news, refreshNews, started } = useCity();
  if (news.status === "loading") return <Loading rows={limit} />;
  if (!news.feed) return <Failed retry={refreshNews} busy={news.refreshing} />;
  const items = news.feed.items.filter((n) => !only || only(n)).slice(0, limit);
  return (
    <div className="stories">
      {items.map((n) => (
        <Story key={n.id} item={n} now={Math.max(started, Date.parse(news.feed!.fetched))} />
      ))}
      {!items.length && <p className="quiet">{empty}</p>}
    </div>
  );
}
const Loading = ({ rows }: { rows: number }) => (
  <div className="stories" aria-label="Loading headlines">
    {Array.from({ length: rows }, (_, i) => (
      <div key={i} className="skeleton story-skeleton" />
    ))}
  </div>
);
const Failed = ({ retry, busy }: { retry: () => void; busy: boolean }) => (
  <div className="empty" role="alert">
    <strong>Headlines could not be loaded</strong>
    <p>Check your connection. Work sites and reporting still work.</p>
    <button className="link" onClick={retry} disabled={busy}>
      {busy ? "Trying again…" : "Try again"}
    </button>
  </div>
);

const quality = (aqi: number) =>
  aqi <= 50
    ? "Good"
    : aqi <= 100
      ? "Moderate"
      : aqi <= 150
        ? "Unhealthy for sensitive groups"
        : aqi <= 200
          ? "Unhealthy"
          : "Very unhealthy";
function Today() {
  const { news, started } = useCity();
  const o = news.feed?.outlook;
  return (
    <div className="today">
      <div>
        <span className="eyebrow">Karachi today</span>
        <h2>
          {started
            ? new Date(started).toLocaleDateString("en-GB", {
                weekday: "long",
                day: "numeric",
                month: "long",
                timeZone: "Asia/Karachi",
              })
            : "Today"}
        </h2>
      </div>
      {o && (
        <dl>
          <div>
            <dt>
              <Thermometer size={15} /> Temperature
            </dt>
            <dd>{o.temperature}°C</dd>
          </div>
          <div>
            <dt>
              <CloudRain size={15} /> Chance of rain
            </dt>
            <dd>{o.rain}%</dd>
          </div>
          <div>
            <dt>
              <Eye size={15} /> Visibility
            </dt>
            <dd>{o.visibility} km</dd>
          </div>
          <div>
            <dt>
              <Wind size={15} /> Air quality
            </dt>
            <dd>
              {o.aqi ?? "Unavailable"} {o.aqi !== null && <small>{quality(o.aqi)}</small>}
            </dd>
          </div>
        </dl>
      )}
    </div>
  );
}
const dayOf = (date: string | number) => datePKT(new Date(date));

export function DailyFeed() {
  const { news, refreshNews, started } = useCity();
  const [topic, setTopic] = useState<Topic | "All">("All");
  const [road, onlyRoad] = useState(false);
  const [query, search] = useState("");
  const [shown, show] = useState(20);
  const feed = news.feed;
  const now = Math.max(started, feed ? Date.parse(feed.fetched) : 0);
  const matching = (feed?.items ?? []).filter(
    (n) =>
      (!road || n.corridor) &&
      (n.title + " " + n.source + " " + (n.place?.name ?? ""))
        .toLowerCase()
        .includes(query.trim().toLowerCase()),
  );
  const items = matching.filter((n) => topic === "All" || n.topic === topic);
  const today = dayOf(now),
    yesterday = dayOf(now - 86400000);
  const groups: [string, NewsItem[]][] = [];
  for (const n of items.slice(0, shown)) {
    const day = dayOf(n.published);
    const label = day === today ? "Today" : day === yesterday ? "Yesterday" : day;
    if (groups.at(-1)?.[0] !== label) groups.push([label, []]);
    groups.at(-1)![1].push(n);
  }
  const down = feed?.sources.filter((s) => !s.ok).map((s) => s.name) ?? [];
  return (
    <section className="panel daily" aria-label="Daily news">
      <div className="panel-head">
        <h2>
          <Newspaper className="accent" />
          Daily Halat
        </h2>
        <div className="flex items-center gap-3">
          <small aria-live="polite">
            {news.status === "loading"
              ? "Loading headlines…"
              : feed &&
                (news.status === "saved" ? "Offline copy from " : "Updated ") +
                  (dayOf(feed.fetched) === today ? "" : dayOf(feed.fetched) + ", ") +
                  timePKT(new Date(feed.fetched)) +
                  " PKT"}
          </small>
          <button className="control" onClick={refreshNews} disabled={news.refreshing}>
            <RefreshCw size={15} className={news.refreshing ? "animate-spin" : ""} />
            Refresh
          </button>
        </div>
      </div>
      <Today />
      <div className="feed-tools">
        <label className="search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Search headlines"
            placeholder="Search headlines or an area"
            value={query}
            onChange={(e) => search(e.target.value)}
          />
        </label>
        <button className="chip" aria-pressed={road} onClick={() => onlyRoad(!road)}>
          <TrafficCone size={15} /> University Road only
        </button>
      </div>
      <div className="chips" role="group" aria-label="News topic">
        {(["All", ...topics] as const).map((t) => (
          <button key={t} className="chip" aria-pressed={topic === t} onClick={() => setTopic(t)}>
            {t}
            <b>{t === "All" ? matching.length : matching.filter((n) => n.topic === t).length}</b>
          </button>
        ))}
      </div>
      {news.status === "loading" && <Loading rows={6} />}
      {news.status === "failed" && <Failed retry={refreshNews} busy={news.refreshing} />}
      {groups.map(([label, list]) => (
        <div key={label} className="day">
          <h3>{label}</h3>
          <div className="stories">
            {list.map((n) => (
              <Story key={n.id} item={n} now={now} />
            ))}
          </div>
        </div>
      ))}
      {feed && !items.length && (
        <Empty
          reset={() => {
            setTopic("All");
            onlyRoad(false);
            search("");
          }}
        />
      )}
      {items.length > shown && (
        <button className="control more" onClick={() => show(shown + 20)}>
          Show more ({items.length - shown})
        </button>
      )}
      {feed && (
        <p className="feed-note">
          Headlines from the last 7 days, from {new Set(feed.sources.map((s) => s.name)).size} feeds.
          Topics are sorted automatically and can be wrong.
          {down.length > 0 && " Not responding now: " + down.join(", ") + "."}
        </p>
      )}
    </section>
  );
}

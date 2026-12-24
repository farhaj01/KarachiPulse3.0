import { feeds, parseFeed, selectNews, type NewsFeed, type Outlook, type Raw } from "@/lib/news";

// Read at request time and shared between visitors for ten minutes by the memo below.
export const dynamic = "force-dynamic";

const FRESH = 10 * 60000;
const headers = {
  "User-Agent": "Mozilla/5.0 (compatible; RSS reader)",
  Accept: "application/rss+xml, */*",
};
/** A week of each feed. Keeps stories that have scrolled off a short feed or whose publisher is down. */
const WEEK = 7 * 86400000;
const saved = new Map<string, Raw[]>();
/** Readers wait this long. A slower publisher still lands in `saved` for the next refresh. */
const PATIENCE = 5000;
let weather: Outlook | null = null;
let latest: { at: number; feed: NewsFeed } | undefined;
let running: ReturnType<typeof collect> | undefined;

async function read(url: string) {
  const response = await fetch(url, { headers, cache: "no-store", signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw Error(url + " " + response.status);
  return response;
}
async function outlook(): Promise<Outlook | null> {
  const where = "latitude=24.88&longitude=67.055&timezone=Asia%2FKarachi";
  const [weather, air] = await Promise.allSettled([
    read(
      "https://api.open-meteo.com/v1/forecast?" +
        where +
        "&current=temperature_2m,wind_speed_10m,visibility&daily=precipitation_probability_max&forecast_days=1",
    ).then((r) => r.json()),
    read("https://air-quality-api.open-meteo.com/v1/air-quality?" + where + "&current=us_aqi").then(
      (r) => r.json(),
    ),
  ]);
  if (weather.status === "rejected") return null;
  const { current, daily } = weather.value;
  const aqi = air.status === "fulfilled" ? air.value.current?.us_aqi : null;
  if (![current?.temperature_2m, current?.wind_speed_10m, current?.visibility].every(Number.isFinite))
    return null;
  return {
    temperature: Math.round(current.temperature_2m),
    wind: Math.round(current.wind_speed_10m),
    visibility: Math.round(current.visibility / 1000),
    rain: daily?.precipitation_probability_max?.[0] ?? 0,
    aqi: Number.isFinite(aqi) ? Math.round(aqi) : null,
    time: current.time + "+05:00",
  };
}
async function collect(): Promise<{ feed: NewsFeed; complete: boolean }> {
  const now = Date.now();
  const done = new Map<string, boolean>();
  const all = Promise.all([
    outlook()
      .catch(() => null)
      .then((o) => {
        weather = o;
      }),
    ...feeds.map(async ({ name, url }) => {
      try {
        const items = parseFeed((await (await read(url)).text()).slice(0, 1_500_000)).map((i) => ({
          ...i,
          source: name,
        }));
        if (!items.length) throw Error("Empty feed");
        const known = new Set(items.map((i) => i.url));
        const older = (saved.get(url) ?? []).filter((i) => !known.has(i.url) && i.time > now - WEEK);
        saved.set(url, [...items, ...older].slice(0, 300));
        done.set(url, true);
      } catch {
        done.set(url, false);
      }
    }),
  ]);
  await Promise.race([all, new Promise((resolve) => setTimeout(resolve, PATIENCE))]);
  const items = selectNews(
    feeds.flatMap((f) => saved.get(f.url) ?? []),
    now,
  );
  const publishers = [...new Set(feeds.map((f) => f.name))];
  const feed = {
    items,
    outlook: weather,
    sources: publishers.map((name) => ({
      name,
      ok: feeds.some((f) => f.name === name && done.get(f.url)),
      count: items.filter((i) => i.source === name).length,
    })),
    fetched: new Date(now).toISOString(),
  };
  return { feed, complete: done.size === feeds.length };
}
export async function GET() {
  if (!latest || Date.now() - latest.at > FRESH) {
    running ??= collect().finally(() => (running = undefined));
    const { feed, complete } = await running;
    // Look again after a minute if some publishers were still answering, and at once after a total failure.
    const at = !feed.items.length ? 0 : complete ? Date.now() : Date.now() - FRESH + 60000;
    if (feed.items.length || !latest) latest = { at, feed };
  }
  const { feed } = latest;
  return Response.json(feed, {
    status: feed.items.length || feed.outlook ? 200 : 503,
    headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=600" },
  });
}

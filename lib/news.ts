import type { Point } from "../data/projects";
import { landmarks } from "../data/corridor.ts";
import { eastbound } from "../data/corridor-geometry.ts";
import { pointAt } from "./geo.ts";

export const topics = ["Traffic", "Roadworks", "Safety", "Utilities", "Weather", "City"] as const;
export type Topic = (typeof topics)[number];
export type NewsItem = {
  id: string;
  title: string;
  url: string;
  source: string;
  published: string;
  topic: Topic;
  /** Mentions University Road, its junctions or the works on it. */
  corridor: boolean;
  /** Places named in the headline that can be shown on the map. */
  place?: { name: string; point: Point };
};
export type Outlook = {
  temperature: number;
  rain: number;
  wind: number;
  visibility: number;
  aqi: number | null;
  time: string;
};
export type NewsFeed = {
  items: NewsItem[];
  sources: { name: string; ok: boolean; count: number }[];
  outlook: Outlook | null;
  fetched: string;
};

/** Publishers' own RSS feeds. Most are national, so selectNews keeps only what concerns Karachi. */
export const feeds: { name: string; url: string }[] = [
  { name: "Dawn", url: "https://www.dawn.com/feeds/pakistan" },
  { name: "Dawn", url: "https://www.dawn.com/feeds/home" },
  { name: "The Express Tribune", url: "https://tribune.com.pk/feed/sindh" },
  { name: "Dawn", url: "https://www.dawn.com/feeds/latest-news" },
  { name: "The Nation", url: "https://www.nation.com.pk/rss/karachi" },
  { name: "The News", url: "https://www.thenews.com.pk/rss/1/1" },
  { name: "The Express Tribune", url: "https://tribune.com.pk/feed/pakistan" },
  { name: "Daily Pakistan", url: "https://en.dailypakistan.com.pk/feed" },
  { name: "Nukta", url: "https://nukta.com/feeds/feed.rss" },
  { name: "Geo News", url: "https://www.geo.tv/rss/1/1" },
  { name: "ARY News", url: "https://arynews.tv/feed/" },
  { name: "ARY News", url: "https://arynews.tv/tag/karachi/feed/" },
  { name: "Aaj English", url: "https://english.aaj.tv/feeds/latest-news" },
  { name: "Times of Karachi", url: "https://timesofkarachi.pk/feed/" },
  { name: "Daily Times", url: "https://dailytimes.com.pk/tag/karachi/feed/" },
  { name: "Business Recorder", url: "https://www.brecorder.com/feeds/pakistan" },
  { name: "Pakistan Observer", url: "https://pakobserver.net/feed/" },
  { name: "Pakistan Observer", url: "https://pakobserver.net/category/karachi/feed/" },
  { name: "ProPakistani", url: "https://propakistani.pk/feed/" },
  { name: "PakWheels", url: "https://www.pakwheels.com/blog/feed/" },
  { name: "Minute Mirror", url: "https://minutemirror.com.pk/feed/" },
  { name: "Bloom Pakistan", url: "https://bloompakistan.com/feed/" },
];

const names: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };
function decode(text: string) {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/&(#x[\da-f]+|#\d+|[a-z]+);/gi, (whole, code: string) => {
      if (code[0] !== "#") return names[code.toLowerCase()] ?? whole;
      const n = /^#x/i.test(code) ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : "";
    });
}
/** Plain text only. Decoded twice because some feeds escape their HTML. */
const plain = (html: string) =>
  decode(decode(html).replace(/<[^>]*>/g, " "))
    .replace(/<[^>]*>/g, " ")
    .replace(/\s+/g, " ")
    .trim();

export function parseFeed(xml: string) {
  return [...xml.matchAll(/<item[\s>]([\s\S]*?)<\/item>/g)].flatMap(([, item]) => {
    const field = (name: string) =>
      item.match(new RegExp("<" + name + "(?:\\s[^>]*)?>([\\s\\S]*?)</" + name + ">"))?.[1] ?? "";
    const title = plain(field("title"));
    const url = plain(field("link"));
    // Tribune writes two-digit years, which engines do not all read the same way.
    const stamp = plain(field("pubDate")).replace(/^(\w+, \d+ \w+) (\d\d) /, "$1 20$2 ");
    const time = Date.parse(stamp);
    if (!title || !/^https?:\/\//.test(url) || !Number.isFinite(time)) return [];
    return { title, url, time, about: plain(field("description")).slice(0, 400) };
  });
}

const karachi =
  /karachi|\bkhi\b|university road|nipa\b|hassan square|safoora|gulshan-[ei]-iqbal|gulistan-[ei]-ja?u?o?har|clifton|korangi|landhi|orangi|lyari|nazimabad|saddar|shah?rah-[ei]-faisal|jinnah road|malir|keamari|lyari expressway|north nazimabad|\bkmc\b|\bkwsc\b|k-electric|transkarachi|mayor (murtaza )?wahab|murtaza wahab|manghopir|hawks ?bay|mazar-[ei]-quaid|sharea faisal|gulberg|liaquatabad|baldia|defence housing|\bdha karachi/i;
/** Market prices, sport and company notices that carry a Karachi dateline but say nothing about the city. */
const noise =
  /\b(gold|silver|petrol|dollar) (rate|price)|stock exchange|\b(psx|kse|psl|t20|odi|ipl|pcb)\b|cricket|squash|football|hockey|championship|tournament|credit rating|rupee|shares|bourse|points|showbiz|actor|actress|celebrit|nikah|\bfbr\b|\bipo\b|cotton|sukuk|\bplayers?\b/i;
const elsewhere =
  /lahore|islamabad|rawalpindi|peshawar|quetta|multan|hyderabad|h’abad|sukkur|larkana|shikarpur|khairpur|matiari|matli|nawabshah|benazirabad|thar\b|tharparkar|umerkot|tando|jacobabad|kotri|punjab|balochistan|\bkp\b/i;
const corridor =
  /university road|red line|trans-?karachi|\bnipa\b|has+an square|saf+oora|mosam|mausam|jail chowrangi|k-?(iv|4)\b/i;
const rules: [Topic, RegExp][] = [
  [
    "Traffic",
    /traffic|diversion|motorist|vehicle|road closure|roads? (to )?(closed|shut|blocked)|clos(ed|ure).*(road|street|intersection)|gridlock|congestion|commuter|e-?challan|parking (fee|ban|plaza|lot)|procession/i,
  ],
  [
    "Safety",
    /kill|\bdead\b|\bdeath|\bdies|injur|robb|dacoit|mugg|police|arrest|custody|fire\b|blaze|blast|explosion|shot|shoot|gunm|murder|extort|crime|rangers|accident|crash|collaps|drown|kidnap|protest|sit-in|strike|\bctd\b|terror|dumper/i,
  ],
  [
    "Roadworks",
    /university road|(red|green|yellow|orange|blue) line|\bbrt\b|flyover|underpass|interchange|expressway|motorway|k-?(iv|4)\b|excavat|another dig|carpeting|road.*(project|rehabilit|repair|makeover|construct)|u-turn/i,
  ],
  [
    "Weather",
    /weather|\brain|temperature|cold wave|heatwave|humid|\bfog|smog|air quality|cyclone|met office|monsoon|\bquake|earthquake/i,
  ],
  [
    "Utilities",
    /water (supply|crisis|shortage|tanker|board|line)|power (cut|outage|supply|breakdown)|electric|load-?shedding|\bgas\b|kwsc|sewer|hydrant|garbage|tariff/i,
  ],
];
export const topicOf = (title: string): Topic =>
  rules.find(([, pattern]) => pattern.test(title))?.[0] ?? "City";

const places: [RegExp, string, Point][] = [
  ...landmarks.map((l): [RegExp, string, Point] => [
    new RegExp(
      "\\b" + l.name.replace(/(?<!Jail) Chowrangi| Mosque/, "").replace("Hassan", "Has+an"),
      "i",
    ),
    l.name,
    pointAt(eastbound, l.at),
  ]),
  [/safari park|university road|red line/i, "University Road", [67.0884, 24.9116]],
  [/ja?u?o?har\b/i, "Gulistan-e-Jauhar", [67.133, 24.914]],
  [/shah?rah-[ei]-faisal/i, "Shahrah-e-Faisal", [67.079, 24.865]],
  [/mazar-[ei]-quaid/i, "Mazar-e-Quaid", [67.0411, 24.8754]],
  [/jinnah road|green line/i, "M.A. Jinnah Road", [67.02505, 24.8651]],
  [/clifton|sea ?view/i, "Clifton", [67.027, 24.815]],
  [/korangi/i, "Korangi", [67.132, 24.831]],
  [/orangi/i, "Orangi Town", [66.984, 24.958]],
  [/lyari/i, "Lyari", [66.989, 24.873]],
  [/nazimabad/i, "Nazimabad", [67.031, 24.93]],
  [/saddar/i, "Saddar", [67.028, 24.857]],
  [/landhi/i, "Landhi", [67.189, 24.837]],
  [/sohrab goth/i, "Sohrab Goth", [67.087, 24.947]],
  [/\bmalir\b/i, "Malir", [67.187, 24.904]],
];
const words = (title: string) =>
  new Set(
    title
      .toLowerCase()
      .replace(/[^\p{L}\p{N} ]/gu, " ")
      .split(/\s+/)
      .filter((w) => w.length > 3 && w !== "karachi"),
  );
/** True when two headlines share most of their longer words. */
export function sameStory(a: string, b: string) {
  const x = words(a),
    y = words(b);
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared >= 3 && shared / Math.min(x.size, y.size) >= 0.6;
}

export type Raw = ReturnType<typeof parseFeed>[number] & { source: string };
/** A headline naming the city counts. Otherwise the summary must, and the subject must affect residents. */
function aboutKarachi({ title, about }: Raw) {
  if (noise.test(title) && !corridor.test(title)) return false;
  if (karachi.test(title)) return true;
  return !elsewhere.test(title) && /karachi/i.test(about) && topicOf(title) !== "City";
}
export function selectNews(raw: Raw[], now: number, days = 7): NewsItem[] {
  const kept: NewsItem[] = [];
  const recent = raw
    .filter((r) => r.time > now - days * 86400000 && r.time < now + 3600000)
    .filter(aboutKarachi)
    .sort((a, b) => b.time - a.time);
  for (const r of recent) {
    if (kept.some((k) => k.url === r.url || sameStory(k.title, r.title))) continue;
    const found = places.find(([pattern]) => pattern.test(r.title));
    kept.push({
      id: r.url,
      title: r.title,
      url: r.url,
      source: r.source,
      published: new Date(r.time).toISOString(),
      topic: topicOf(r.title),
      corridor: corridor.test(r.title + " " + r.about),
      place: found && { name: found[1], point: found[2] },
    });
  }
  return kept;
}

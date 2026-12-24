import type { Point } from "./projects";
import { eastbound, westbound } from "./corridor-geometry.ts";
import { locate, pointAt, slice } from "../lib/geo.ts";

/*
 * University Road, as reported. Every entry here comes from the linked news reports or notices.
 * Nothing is estimated: when no report gives a percentage, side of the road or end date, the entry
 * says so. To update an entry, change the text, set `reported` to the date of the newest report and
 * add that report to `sources`.
 */
export type Condition = "Closed" | "Two-way" | "Works" | "Open";
export const conditions: Record<Condition, { color: string; label: string; meaning: string }> = {
  Closed: { color: "#ff525c", label: "Closed", meaning: "Closed to through traffic" },
  "Two-way": { color: "#c08bff", label: "Two-way", meaning: "Carries both directions" },
  Works: { color: "#ffad21", label: "Works", meaning: "Open beside construction" },
  Open: { color: "#13d597", label: "New, open", meaning: "Finished and open to traffic" },
};
export const workKinds = ["Closures", "Water pipeline", "Red Line BRT", "Now open"] as const;
export type WorkKind = (typeof workKinds)[number];
export type Source = { title: string; publisher: string; date: string; url: string };
export type Work = {
  id: string;
  name: string;
  kinds: WorkKind[];
  condition: Condition;
  /** Metres from Numaish Chowrangi along the eastbound carriageway. */
  span: [number, number];
  /** Carriageway conditions, for stretches. Spots have none and draw as a pin only. */
  sides?: { east: Condition; west: Condition };
  summary: string;
  work: string[];
  drivers: string[];
  walkers?: string;
  builder: string;
  owner: "transkarachi" | "kwsc";
  deadline?: { date: string; label: string; note: string };
  progress: string;
  reported: string;
  approximate?: string;
  sources: Source[];
};

const src = {
  pipeline: {
    title: "K-IV pipeline-laying work on University Road remains incomplete even after a year",
    publisher: "Dawn",
    date: "2026-12-06",
    url: "https://www.dawn.com/news/2049306/k-iv-pipeline-laying-work-on-karachis-university-road-remains-incomplete-even-after-a-year",
  },
  risk: {
    title: "University Road faces another deadline risk",
    publisher: "PakWheels",
    date: "2026-12-07",
    url: "https://www.pakwheels.com/blog/karachis-university-road-faces-another-deadline-risk/",
  },
  dig: {
    title: "Karachi braces for another dig",
    publisher: "The Express Tribune",
    date: "2026-12-24",
    url: "https://tribune.com.pk/story/2647174/city-braces-for-another-dig",
  },
  closure: {
    title: "Traffic rerouted between Hassan Square and NIPA",
    publisher: "Minute Mirror",
    date: "2026-11-14",
    url: "https://minutemirror.com.pk/university-road-closure-traffic-rerouted-between-hassan-square-and-nipa-660567/",
  },
  diversions: {
    title: "Diversions announced on University Road",
    publisher: "ProPakistani",
    date: "2026-11-14",
    url: "https://propakistani.pk/2026/11/14/diversions-announced-on-karachis-university-road/",
  },
  tour: {
    title: "We toured Karachi’s Red Line to bring you this update",
    publisher: "Dawn",
    date: "2026-10-22",
    url: "https://www.dawn.com/news/2038976/we-toured-karachis-red-line-to-bring-you-this-update",
  },
  lot2: {
    title: "Red Line’s Numaish to Mosamiyat section",
    publisher: "Dawn",
    date: "2026-10-12",
    url: "https://www.dawn.com/news/2036481",
  },
  adb: {
    title: "ADB attaches strings to continued funding for Red Line",
    publisher: "Dawn",
    date: "2026-11-17",
    url: "https://www.dawn.com/news/2045043/adb-attaches-strings-to-continued-funding-for-karachi-brt-red-line-project",
  },
  fwo: {
    title: "FWO resumes work on Red Line BRT, says Murtaza Wahab",
    publisher: "Geo News",
    date: "2026-04-26",
    url: "https://www.geo.tv/latest/661697-fwo-resumes-work-on-karachis-red-line-brt-says-murtaza-wahab",
  },
  service: {
    title: "Two major roads shut amid construction",
    publisher: "Daily Pakistan",
    date: "2026-05-09",
    url: "https://en.dailypakistan.com.pk/09-May-2026/karachi-traffic-update-as-two-major-roads-shut-amid-construction-chaos",
  },
  globe: {
    title: "Karachi’s iconic globe moves after more than six decades",
    publisher: "Aaj English",
    date: "2026-12-07",
    url: "https://english.aaj.tv/news/330483755/karachis-iconic-globe-moves-after-more-than-six-decades",
  },
  uturn: {
    title: "New elevated U-turn on University Road",
    publisher: "Minute Mirror",
    date: "2026-11-05",
    url: "https://minutemirror.com.pk/new-elevated-u-turn-to-improve-traffic-flow-on-karachis-university-road-656716/",
  },
  limit: {
    title: "TransKarachi announces speed limit for new elevated U-turn",
    publisher: "ProPakistani",
    date: "2026-11-10",
    url: "https://propakistani.pk/2026/11/10/transkarachi-announces-speed-limit-for-new-elevated-u-turn/",
  },
  mosamiyat: {
    title: "Mosamiyat flyover inaugurated",
    publisher: "Dawn",
    date: "2026-09-28",
    url: "https://www.dawn.com/news/2033203",
  },
  safoora: {
    title: "Safoora Flyover’s first level opened to traffic",
    publisher: "Dawn",
    date: "2026-12-07",
    url: "https://www.dawn.com/news/2049487",
  },
} satisfies Record<string, Source>;

const place = (name: string, lng: number, lat: number) => ({
  name,
  at: Math.round(locate([lng, lat], eastbound).along),
});
export const landmarks = [
  place("Numaish Chowrangi", 67.0362, 24.873),
  place("Islamia College", 67.0457, 24.8784),
  place("Jail Chowrangi", 67.0566, 24.8849),
  place("Old Sabzi Mandi", 67.0651, 24.8947),
  place("Hassan Square", 67.0726, 24.9008),
  place("Baitul Mukarram Mosque", 67.0831, 24.908),
  place("Federal Urdu University", 67.0894, 24.912),
  place("NIPA Chowrangi", 67.097, 24.9179),
  place("Safari Park", 67.105, 24.924),
  place("NED University", 67.1134, 24.9288),
  place("Karachi University", 67.1197, 24.9314),
  place("Sheikh Zayed Islamic Centre", 67.1303, 24.9342),
  place("Mosamiyat", 67.1426, 24.9368),
  place("Safoora Chowrangi", 67.1561, 24.9392),
];
const at = (name: string) => landmarks.find((l) => l.name === name)!.at;
export const corridorEnd = at("Safoora Chowrangi") + 550;

export const works: Work[] = [
  {
    id: "numaish-jail",
    name: "Numaish to Jail Chowrangi",
    kinds: ["Red Line BRT"],
    condition: "Works",
    span: [0, at("Jail Chowrangi")],
    sides: { east: "Works", west: "Works" },
    summary:
      "Red Line Lot 2. The original contract was cancelled in April and stations are still to be built.",
    work: [
      "FWO took over the mixed-traffic lanes, service roads and storm drains in May 2026.",
      "Stations and the bus corridor need a new contractor. Bids were submitted on 8 October.",
      "An underground bus staging area for about 100 buses is planned at Numaish.",
    ],
    drivers: [
      "Expect narrowed lanes and slow traffic beside the median.",
      "Traffic police closed the Jail Road to Mazar-e-Quaid route on 9 May. No report says whether it has fully reopened.",
    ],
    builder: "FWO (lanes and drains) for TransKarachi",
    owner: "transkarachi",
    deadline: {
      date: "2026-12-31",
      label: "Traffic lanes and drains",
      note: "The new bus corridor contractor gets 18 months from award.",
    },
    progress: "No figure published for this stretch",
    reported: "2026-11-17",
    sources: [src.adb, src.tour, src.lot2, src.service],
  },
  {
    id: "globe",
    name: "Globe monument moved",
    kinds: ["Red Line BRT"],
    condition: "Works",
    span: [at("Islamia College"), at("Islamia College")],
    summary: "The globe was moved to a site in front of Islamia College to clear the Red Line’s path.",
    work: ["Two cranes moved the 75-tonne monument. It is due to be repainted and relit."],
    drivers: ["The reports do not mention any lane closure left in place after the move."],
    builder: "TransKarachi",
    owner: "transkarachi",
    progress: "Moved. Refurbishment still to come",
    reported: "2026-12-07",
    sources: [src.globe],
  },
  {
    id: "jail-hassan",
    name: "Jail Chowrangi to Hassan Square",
    kinds: ["Red Line BRT"],
    condition: "Works",
    span: [at("Jail Chowrangi"), at("Hassan Square")],
    sides: { east: "Works", west: "Works" },
    summary: "Traffic lanes and storm drains are being rebuilt beside the unfinished Red Line corridor.",
    work: [
      "FWO is rebuilding the mixed-traffic lanes, service roads and drains.",
      "The Red Line bus corridor and stations are waiting on the re-tendered Lot 2 contract.",
    ],
    drivers: [
      "This is the approach to the NIPA closure. Heading for NIPA, you are moved to the opposite carriageway at Hassan Square.",
    ],
    builder: "FWO for TransKarachi",
    owner: "transkarachi",
    deadline: {
      date: "2026-12-31",
      label: "Traffic lanes and drains",
      note: "The first 90-day target, set in April, passed in late July.",
    },
    progress: "No figure published for this stretch",
    reported: "2026-11-17",
    sources: [src.adb, src.tour, src.lot2, src.fwo],
  },
  {
    id: "hassan-uturn",
    name: "Hassan Square bridge U-turn",
    kinds: ["Closures"],
    condition: "Closed",
    span: [at("Hassan Square"), at("Hassan Square")],
    summary: "The U-turn at the bridge is closed. Turn at Gharibabad instead.",
    work: ["Closed as part of the diversion for work between Hassan Square and NIPA."],
    drivers: ["From the bridge, continue straight towards Gharibabad and make your U-turn there."],
    builder: "Karachi Traffic Police diversion",
    owner: "transkarachi",
    progress: "No reopening date published",
    reported: "2026-11-14",
    sources: [src.closure, src.diversions],
  },
  {
    id: "hassan-nipa",
    name: "Hassan Square to NIPA",
    kinds: ["Closures", "Water pipeline"],
    condition: "Closed",
    span: [at("Hassan Square"), at("NIPA Chowrangi")],
    sides: { east: "Closed", west: "Two-way" },
    summary:
      "The NIPA-bound side is dug up for K-IV water mains. The opposite side carries traffic both ways.",
    work: [
      "96-inch and 72-inch water mains are being laid along 2.7 km. Digging began in November 2025.",
      "Hassan Square to Baitul Mukarram Mosque, about 1.4 km, has passed its pressure test.",
      "The other 1.3 km is not finished. About 40 ft of pipe is still to be laid, and a K-Electric line needs 100 ft of digging that could take 45 days.",
      "Once the pipes are tested, the road goes back to the Red Line project for rebuilding.",
    ],
    drivers: [
      "Towards NIPA: cross to the opposite carriageway at Hassan Square, then rejoin the main road.",
      "Towards Hassan Square: stay on your side, but expect oncoming traffic.",
      "The bridge U-turn at Hassan Square is closed. Turn at Gharibabad.",
    ],
    walkers: "No report describes a protected crossing here. Watch for traffic from both directions.",
    builder: "KWSSIP, the water corporation’s project unit",
    owner: "kwsc",
    deadline: {
      date: "2026-12-31",
      label: "Pipeline work",
      note: "Dawn reported on 6 December that this date is almost impossible to meet. The first deadline was 30 December 2025.",
    },
    progress: "1.4 of 2.7 km has passed its pressure test",
    reported: "2026-12-24",
    sources: [src.dig, src.risk, src.pipeline, src.closure, src.diversions],
  },
  {
    id: "nipa-mosamiyat",
    name: "NIPA to Mosamiyat",
    kinds: ["Red Line BRT", "Closures"],
    condition: "Works",
    span: [at("NIPA Chowrangi"), at("Mosamiyat")],
    sides: { east: "Works", west: "Works" },
    summary:
      "Red Line work past Safari Park, NED and Karachi University. The service road towards NIPA was closed in May.",
    work: [
      "FWO is rebuilding the mixed-traffic lanes, service roads and drains.",
      "The bus corridor and stations are waiting on the re-tendered Lot 2 contract.",
      "The Bagh-e-Karachi bus depot, at the old Aladin Park, is due in July 2027.",
    ],
    drivers: [
      "The service road from Mosamiyat to NIPA was shut on 9 May, with traffic moved to the main road. No report confirms it has reopened.",
      "Use the elevated U-turn near Karachi University if you are coming from Safoora and need to turn back.",
    ],
    builder: "FWO for TransKarachi",
    owner: "transkarachi",
    deadline: {
      date: "2026-12-31",
      label: "Traffic lanes and drains",
      note: "The new bus corridor contractor gets 18 months from award.",
    },
    progress: "No figure published for this stretch",
    reported: "2026-11-17",
    sources: [src.adb, src.tour, src.lot2, src.service],
  },
  {
    id: "ku-uturn",
    name: "Karachi University elevated U-turn",
    kinds: ["Now open", "Red Line BRT"],
    condition: "Open",
    span: [at("Karachi University") + 380, at("Karachi University") + 380],
    summary: "Open since 5 November for drivers from Safoora turning back. The limit is 30 km/h.",
    work: [
      "The first elevated U-turn to open on the Red Line. TransKarachi calls it KU Elevated U-Turn 2.",
    ],
    drivers: [
      "Keep under 30 km/h. The ramps are a single lane, 5 m wide.",
      "Cars and buses up to 12 m long can use it.",
      "There is no merging lane at the bottom. You join three lanes of moving traffic directly.",
    ],
    builder: "TransKarachi, FWO",
    owner: "transkarachi",
    progress: "Open to traffic",
    reported: "2026-11-10",
    approximate:
      "Reports place this near Karachi University without naming the gate, so the pin is approximate.",
    sources: [src.limit, src.uturn],
  },
  {
    id: "mosamiyat-flyover",
    name: "Mosamiyat flyover",
    kinds: ["Now open", "Red Line BRT"],
    condition: "Open",
    span: [at("Mosamiyat"), at("Mosamiyat")],
    summary: "Inaugurated on 27 September and due to open to the public two days later.",
    work: ["One of the Red Line’s grade-separated junctions, where Lot 1 meets Lot 2."],
    drivers: ["Follow the lane signs early. Work continues on both sides of the junction."],
    builder: "TransKarachi",
    owner: "transkarachi",
    progress: "Inaugurated",
    reported: "2026-09-28",
    sources: [src.mosamiyat],
  },
  {
    id: "mosamiyat-safoora",
    name: "Mosamiyat to Safoora",
    kinds: ["Red Line BRT"],
    condition: "Works",
    span: [at("Mosamiyat"), corridorEnd],
    sides: { east: "Works", west: "Works" },
    summary: "Red Line Lot 1, the section furthest along. It continues past Safoora to Malir Halt.",
    work: [
      "Lot 1 is 9.4 km with six stations. TransKarachi’s target for the main corridor is December 2026.",
      "The Malir Halt end is due in April 2027. TransKarachi’s date for the whole Red Line is June 2028.",
    ],
    drivers: [
      "The first level of the Safoora flyover is open and takes traffic towards Check Post No. 5.",
    ],
    builder: "Zahir Khan & Brothers for TransKarachi",
    owner: "transkarachi",
    deadline: {
      date: "2026-12-31",
      label: "Lot 1 main corridor",
      note: "Extended from May 2024, then June 2026.",
    },
    progress: "The whole Red Line was less than half done in October",
    reported: "2026-12-07",
    sources: [src.safoora, src.adb, src.tour],
  },
  {
    id: "safoora-flyover",
    name: "Safoora flyover, level 1",
    kinds: ["Now open", "Red Line BRT"],
    condition: "Open",
    span: [at("Safoora Chowrangi"), at("Safoora Chowrangi")],
    summary: "The first level opened on 6 December, between Mosamiyat and Check Post No. 5.",
    work: ["The first level carries general traffic. No opening date is published for the rest."],
    drivers: [
      "Use the flyover for Check Post No. 5. Stay at ground level to turn at Safoora Chowrangi.",
    ],
    builder: "TransKarachi",
    owner: "transkarachi",
    progress: "First level open",
    reported: "2026-12-07",
    sources: [src.safoora],
  },
];
export const workById = (id: string) => works.find((w) => w.id === id);
export const stretches = works.filter((w) => w.sides);
export const spots = works.filter((w) => !w.sides);
export const middle = (w: Work) => (w.span[0] + w.span[1]) / 2;
export const workPoint = (w: Work): Point => pointAt(eastbound, middle(w));
export const latestReport = works
  .map((w) => w.reported)
  .sort()
  .at(-1)!;

const starts = (w: Work) => pointAt(eastbound, w.span[0]);
const ends = (w: Work) => pointAt(eastbound, w.span[1]);
export const lanes = stretches.flatMap((w) => [
  {
    work: w.id,
    side: "east" as const,
    condition: w.sides!.east,
    path: slice(eastbound, ...w.span),
  },
  {
    work: w.id,
    side: "west" as const,
    condition: w.sides!.west,
    path: slice(westbound, locate(ends(w), westbound).along, locate(starts(w), westbound).along),
  },
]);

/** The place on University Road for a map point, or nothing if the point is off the road. */
export function onCorridor(p: Point, within = 180) {
  const { away, along } = locate(p, eastbound);
  if (away > within) return;
  return {
    along,
    landmark: landmarks.reduce((a, b) => (Math.abs(a.at - along) < Math.abs(b.at - along) ? a : b)),
    stretch: stretches.find((w) => along >= w.span[0] && along <= w.span[1]),
  };
}
/** Works met on a trip between two landmarks, in the order a driver reaches them. */
export function trip(from: number, to: number) {
  const [a, b] = from < to ? [from, to] : [to, from];
  const side = from < to ? ("east" as const) : ("west" as const);
  const found = works
    .filter((w) => (w.sides ? w.span[0] < b && w.span[1] > a : w.span[0] >= a && w.span[0] <= b))
    .sort((x, y) => x.span[0] - y.span[0] || x.span[1] - y.span[1]);
  if (side === "west") found.reverse();
  return found.map((work) => ({ work, condition: work.sides?.[side] ?? work.condition }));
}
export const daysBetween = (from: string, now: number) =>
  Math.floor((now + 5 * 3600000) / 86400000) - Math.floor(Date.parse(from) / 86400000);

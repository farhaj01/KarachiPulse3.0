import { overall, projects } from "./projects.ts";

export type Severity = "Low" | "Moderate" | "High";
export const monthly = [
  { month: "Jul", progress: 39, budget: 1.2 },
  { month: "Aug", progress: 43, budget: 1.8 },
  { month: "Sep", progress: 48, budget: 1.6 },
  { month: "Oct", progress: 53, budget: 2.4 },
  { month: "Nov", progress: overall - 4, budget: 2.1 },
  { month: "Dec", progress: overall, budget: 2.8 },
];
export const drainage = [
  ["Drains cleared", 84],
  ["Pumps operational", 92],
  ["Culverts inspected", 76],
  ["Outfalls ready", 80],
] as const;
export const initiatives = [
  [
    "Mass transit expansion",
    "Red Line bus lanes, accessible stations and road rehabilitation along University Road.",
    "BRT-01",
    2,
  ],
  [
    "Stormwater overhaul",
    "Wider drains and bridge improvements to carry runoff through Chatak Nala.",
    "JHR-02",
    1,
  ],
  [
    "Road rehabilitation grants",
    "Town-level resurfacing and retaining wall repairs on the Orangi corridor.",
    "ORG-08",
    0,
  ],
  [
    "Urban resilience",
    "New water distribution crossings connecting northern neighbourhoods to K-IV.",
    "KIV-05",
    0,
  ],
] as const;
/** Reported events, newest first. Each links to its report. */
export const milestones = [
  {
    date: "6 Dec 2026",
    title: "Safoora flyover opens, level 1",
    detail: "The Sindh government opened the first level, linking Mosamiyat and Check Post No. 5.",
    source: "Dawn",
    url: "https://www.dawn.com/news/2049487",
  },
  {
    date: "5 Nov 2026",
    title: "Elevated U-turn near Karachi University",
    detail: "TransKarachi opened it for traffic from Safoora. The speed limit is 30 km/h.",
    source: "Minute Mirror",
    url: "https://minutemirror.com.pk/new-elevated-u-turn-to-improve-traffic-flow-on-karachis-university-road-656716/",
  },
  {
    date: "27 Sep 2026",
    title: "Mosamiyat flyover inaugurated",
    detail: "Senior Minister Sharjeel Inam Memon inaugurated the Red Line flyover on University Road.",
    source: "Dawn",
    url: "https://www.dawn.com/news/2033203",
  },
  {
    date: "26 Apr 2026",
    title: "Work resumes on University Road",
    detail: "Mayor Murtaza Wahab announced that FWO had restarted work on Red Line Lot 2.",
    source: "Geo News",
    url: "https://www.geo.tv/latest/661697-fwo-resumes-work-on-karachis-red-line-brt-says-murtaza-wahab",
  },
] as const;

export type TrafficReading = { id: string; segment: number; speed: number };
export type TrafficProvider = (sample: number) => TrafficReading[];
export const simulatedTraffic: TrafficProvider = (sample) =>
  projects.flatMap((project, i) =>
    project.segments.flatMap(({ speed }, segment) =>
      speed === null
        ? []
        : {
            id: project.id,
            segment,
            speed: speed + Math.round(3 * Math.sin((sample + i * 2 + segment) * 1.36)),
          },
    ),
  );
export const congestion = (speed: number) => (speed < 20 ? "Heavy" : speed < 32 ? "Moderate" : "Clear");

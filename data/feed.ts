import { overall, projects } from "./projects";

export const categories = ["Road closures", "Drainage", "Utilities", "City events"] as const;
export type Severity = "Low" | "Moderate" | "High";
export type Advisory = {
  title: string;
  category: (typeof categories)[number];
  detail: string;
  severity: Severity;
  minutes: number;
  project: string;
  segment: number;
};
export const advisories: Advisory[] = [
  {
    category: "Road closures",
    title: "Lane closures on University Road near NIPA",
    detail:
      "Two outbound lanes are reserved for Red Line works. Traffic is moving through the service lane along Rashid Minhas Road.",
    severity: "High",
    minutes: 4,
    project: "BRT-01",
    segment: 1,
  },
  {
    category: "Drainage",
    title: "Drain cleaning underway at Chatak Nala",
    detail:
      "Desilting crews are removing debris from the stormwater channel. The adjacent bridge is operating at reduced width.",
    severity: "Moderate",
    minutes: 12,
    project: "JHR-02",
    segment: 1,
  },
  {
    category: "Utilities",
    title: "K-IV utility survey in North Nazimabad",
    detail:
      "A planned water supply interruption from 10 am to 2 pm will affect the blocks around the proposed crossing.",
    severity: "Moderate",
    minutes: 26,
    project: "KIV-05",
    segment: 1,
  },
  {
    category: "City events",
    title: "Weekend heritage walk in Clifton",
    detail:
      "The heritage trail will open to pedestrians on Sunday morning. Drop-off space will be available near the park entrance.",
    severity: "Low",
    minutes: 52,
    project: "CLF-09",
    segment: 0,
  },
  {
    category: "Road closures",
    title: "Shoulder repairs near Qayyumabad",
    detail: "The outside shoulder is closed for patching. The main expressway carriageway remains open.",
    severity: "Low",
    minutes: 79,
    project: "MEX-03",
    segment: 0,
  },
  {
    category: "Drainage",
    title: "Monsoon readiness checks in Baldia",
    detail:
      "Field teams are checking culverts and pump access along Hub River Road before the next round of maintenance.",
    severity: "Low",
    minutes: 117,
    project: "HUB-10",
    segment: 0,
  },
  {
    category: "Utilities",
    title: "Streetlight circuit maintenance on Lyari Expressway",
    detail:
      "A short overnight shutdown is scheduled to test the restored lighting circuit between Mauripur and Garden.",
    severity: "Moderate",
    minutes: 154,
    project: "LYR-07",
    segment: 0,
  },
];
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
    1,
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
export const milestones = [
  [
    "20 Dec 2026",
    "Rapid field inspections",
    "6 work sites inspected, with 2 access barriers flagged for removal at NIPA.",
    "BRT-01",
    1,
  ],
  [
    "15 Dec 2026",
    "Chatak Nala cleaning",
    "1.8 km of the channel desilted and 14 truckloads of debris removed.",
    "JHR-02",
    1,
  ],
  [
    "08 Dec 2026",
    "Road carpeting drive",
    "4.2 km of surface repaired across Baldia approach roads.",
    "HUB-10",
    0,
  ],
  [
    "26 Nov 2026",
    "Parks & heritage revival",
    "3 park entrances restored and 450 m of the heritage trail repaved.",
    "CLF-09",
    0,
  ],
  [
    "12 Nov 2026",
    "Streetlight restoration",
    "128 LED fixtures brought back into service along the expressway.",
    "LYR-07",
    0,
  ],
] as const;

export type TrafficReading = { id: string; segment: number; speed: number };
export type TrafficProvider = (sample: number) => TrafficReading[];
export const simulatedTraffic: TrafficProvider = (sample) =>
  projects.flatMap((project, i) =>
    project.segments.map(({ speed }, segment) => ({
      id: project.id,
      segment,
      speed: speed + Math.round(3 * Math.sin((sample + i * 2 + segment) * 1.36)),
    })),
  );
export const congestion = (speed: number) => (speed < 20 ? "Heavy" : speed < 32 ? "Moderate" : "Clear");

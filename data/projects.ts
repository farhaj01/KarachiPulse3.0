import type { FeatureCollection, LineString } from "geojson";
import { corridorEnd, landmarks, onCorridor, stretches, workPoint, type Source } from "./corridor.ts";
import { eastbound, jinnahRoad } from "./corridor-geometry.ts";
import { metres, pointAt, slice } from "../lib/geo.ts";

export type Point = [number, number];
export type District = "East" | "West" | "Central" | "South" | "Malir" | "Korangi" | "Keamari";
export type Status = "In progress" | "Completed" | "Delayed" | "Planned";
export const colors: Record<Status, string> = {
  "In progress": "#ffad21",
  Completed: "#15d29a",
  Delayed: "#ff505b",
  Planned: "#499aff",
};
export const phases = ["Excavation", "Utilities", "Sub-base", "Asphalt", "Lighting & footpaths"];
export interface Segment {
  name: string;
  /** Null when no source publishes a figure. */
  progress: number | null;
  path: Point[];
  lanes: string;
  diversion: string;
  /** Sample speed. Null on reported projects, which carry no invented speeds. */
  speed: number | null;
  eta: string;
}
export interface Project {
  id: string;
  name: string;
  scope: string;
  district: District;
  agency: string;
  contractor: string;
  status: Status;
  image: string;
  segments: Segment[];
  point: Point;
  /** Set on projects taken from published reports. All others are fictitious samples. */
  report?: { summary: string; facts: string[]; progress: string; reported: string; sources: Source[] };
}
const segment = (
  name: string,
  progress: number,
  speed: number,
  eta: string,
  lanes: string,
  diversion: string,
  path: Point[],
): Segment => ({
  name,
  progress,
  speed,
  eta,
  lanes,
  diversion,
  path,
});
const open = "All lanes open";
const direct = "No diversion";
export const projects: Project[] = [
  {
    id: "BRT-01",
    name: "University Road",
    scope: "Red Line BRT & K-IV water mains",
    district: "East",
    agency: "TransKarachi / KW&SC",
    contractor: "FWO, Zahir Khan & Brothers",
    status: "Delayed",
    image: "university",
    point: workPoint(stretches.find((w) => w.id === "hassan-nipa")!),
    segments: stretches.map((w) => ({
      name: w.name,
      progress: null,
      speed: null,
      eta: w.deadline?.date ?? "Not published",
      lanes: w.summary,
      diversion: direct,
      path: slice(eastbound, w.span[0], Math.min(w.span[1], corridorEnd)),
    })),
    report: {
      summary: "Five stretches, tracked separately on the University Road page.",
      facts: [],
      progress: "Less than half done (Oct 2026)",
      reported: "2026-12-24",
      sources: [],
    },
  },
  {
    id: "GRN-11",
    name: "Green Line extension",
    scope: "BRT from Numaish to Municipal Park",
    district: "South",
    agency: "PIDCL",
    contractor: "Not named in reports",
    status: "In progress",
    image: "faisal",
    point: [67.02505, 24.8651],
    segments: [
      {
        name: "M.A. Jinnah Road",
        progress: 75,
        speed: null,
        eta: "Feb 2027",
        lanes: "Three lanes each way are kept for general traffic",
        diversion: "Daudpota Road and Aga Khan III Road crossings stay open",
        path: jinnahRoad,
      },
    ],
    report: {
      summary: "The Green Line is being extended 1.8 km along M.A. Jinnah Road, at ground level.",
      facts: [
        "The Mansfield Street, Preedy Street and Jamila Street crossings are being closed permanently. One report leaves out Jamila Street.",
        "Crossings at Daudpota Road and Aga Khan III Road stay open.",
        "Three stations and six footbridges with lifts are planned.",
        "The official deadline is February 2027. The builders are aiming for January.",
      ],
      progress: "About 75% complete",
      reported: "2026-12-22",
      sources: [
        {
          title: "Ongoing expansion to intensify traffic congestion",
          publisher: "The Express Tribune",
          date: "2026-12-17",
          url: "https://tribune.com.pk/story/2646064/green-line-trap-ongoing-expansion-to-intensify-traffic-congestion",
        },
        {
          title: "Green Line extension to close three major intersections",
          publisher: "PakWheels",
          date: "2026-12-22",
          url: "https://www.pakwheels.com/blog/karachi-green-line-extension-road-closures/",
        },
      ],
    },
  },
  {
    id: "JHR-02",
    name: "Gulistan-e-Jauhar",
    scope: "Road widening & drainage",
    district: "East",
    agency: "KMC / TMC Gulshan",
    contractor: "Eastern Civil Works",
    status: "Delayed",
    image: "jauhar",
    point: [67.14, 24.91],
    segments: [
      segment(
        "Jauhar Morr",
        68,
        14,
        "Apr 2027",
        "One eastbound lane closed",
        "Take the service road from Millennium Mall",
        [
          [67.099, 24.916],
          [67.106, 24.911],
          [67.112, 24.905],
          [67.116, 24.901],
          [67.117, 24.9],
        ],
      ),
      segment(
        "Chatak Nala",
        32,
        12,
        "Aug 2027",
        "Bridge narrowed for stormwater channel widening",
        "Use the temporary crossing via Block 13",
        [
          [67.117, 24.9],
          [67.119, 24.907],
          [67.126, 24.912],
        ],
      ),
      segment(
        "Kamran Chowrangi",
        52,
        19,
        "Jun 2027",
        "Left turn closed for road widening",
        "Block 12 service lane",
        [
          [67.126, 24.912],
          [67.133, 24.91],
          [67.139, 24.907],
          [67.14, 24.91],
          [67.144, 24.927],
        ],
      ),
      segment(
        "Pehelwan Goth",
        28,
        16,
        "Sep 2027",
        "Partial closure for drain excavation",
        "Use the signed route via Jauhar Chowrangi",
        [
          [67.126, 24.912],
          [67.127, 24.907],
          [67.134, 24.902],
          [67.141, 24.9],
        ],
      ),
    ],
  },
  {
    id: "MEX-03",
    name: "Malir Expressway",
    scope: "Shahrah-e-Bhutto · western section",
    district: "Korangi",
    agency: "Sindh PPP Unit",
    contractor: "River Corridor JV",
    status: "In progress",
    image: "malir",
    point: [67.107, 24.863],
    segments: [
      segment(
        "Qayyumabad Interchange",
        88,
        42,
        "Jan 2027",
        "Shoulder closed for resurfacing",
        "Use main carriageway",
        [
          [67.081, 24.83],
          [67.085, 24.834],
          [67.088, 24.845],
          [67.092, 24.851],
          [67.091, 24.858],
          [67.094, 24.861],
          [67.107, 24.863],
        ],
      ),
      segment(
        "Shah Faisal Interchange",
        80,
        39,
        "Mar 2027",
        "One ramp closed",
        "Access via Korangi Causeway",
        [
          [67.107, 24.863],
          [67.111, 24.866],
          [67.122, 24.867],
          [67.131, 24.87],
          [67.145, 24.873],
          [67.154, 24.874],
        ],
      ),
    ],
  },
  {
    id: "SEF-04",
    name: "Shahrah-e-Faisal",
    scope: "Road upgrades & beautification",
    district: "East",
    agency: "KMC",
    contractor: "Metro Roads Ltd.",
    status: "Completed",
    image: "faisal",
    point: [67.06, 24.86],
    segments: [
      segment("Metropole to Karsaz", 100, 36, "Oct 2026", open, direct, [
        [67.028, 24.848],
        [67.034, 24.852],
        [67.039, 24.855],
        [67.047, 24.857],
        [67.051, 24.86],
        [67.06, 24.86],
        [67.067, 24.861],
        [67.079, 24.865],
        [67.096, 24.875],
      ]),
      segment("Karsaz to Airport", 100, 41, "Nov 2026", open, direct, [
        [67.096, 24.875],
        [67.102, 24.877],
        [67.118, 24.884],
        [67.125, 24.887],
        [67.135, 24.887],
        [67.153, 24.8865],
        [67.164, 24.8865],
        [67.181, 24.884],
      ]),
    ],
  },
  {
    id: "KIV-05",
    name: "K-IV Water Pipeline",
    scope: "Water supply & pipeline crossings",
    district: "Central",
    agency: "KW&SC / WAPDA",
    contractor: "Coastal Water JV",
    status: "Planned",
    image: "water",
    point: [67.061, 24.957],
    segments: [
      segment("North Karachi", 0, 33, "Dec 2027", open, direct, [
        [67.089, 25.03],
        [67.086, 25.005],
        [67.086, 24.966],
        [67.075, 24.965],
        [67.067, 24.965],
        [67.061, 24.957],
      ]),
      segment("North Nazimabad", 0, 34, "Dec 2027", open, direct, [
        [67.061, 24.957],
        [67.052, 24.947],
        [67.046, 24.94],
        [67.038, 24.932],
        [67.032, 24.925],
        [67.031, 24.911],
      ]),
    ],
  },
  {
    id: "SAB-06",
    name: "Shahrah-e-Bhutto",
    scope: "Malir Expressway · eastern section",
    district: "Malir",
    agency: "Sindh PPP Unit",
    contractor: "River Corridor JV",
    status: "Completed",
    image: "bhutto",
    point: [67.179, 24.867],
    segments: [
      segment("Quaidabad to Kathore", 100, 55, "May 2026", open, direct, [
        [67.154, 24.874],
        [67.16, 24.873],
        [67.172, 24.869],
        [67.182, 24.866],
        [67.194, 24.866],
        [67.204, 24.867],
        [67.213, 24.868],
        [67.225, 24.868],
        [67.233, 24.875],
        [67.246, 24.897],
        [67.27, 24.91],
        [67.289, 24.943],
        [67.31, 24.976],
        [67.329, 25.004],
      ]),
    ],
  },
  {
    id: "LYR-07",
    name: "Lyari Expressway",
    scope: "Lighting & safety upgrades",
    district: "Keamari",
    agency: "NHA / KMC",
    contractor: "Sindh Lighting Works",
    status: "Completed",
    image: "bhutto",
    point: [67.012, 24.878],
    segments: [
      segment("Mauripur to Garden", 100, 40, "Sep 2026", open, direct, [
        [66.975, 24.871],
        [66.988, 24.877],
        [66.997, 24.881],
        [67.004, 24.881],
        [67.012, 24.878],
        [67.017, 24.879],
        [67.023, 24.884],
        [67.027, 24.888],
        [67.038, 24.893],
      ]),
      segment("Garden to Sohrab Goth", 100, 44, "Oct 2026", open, direct, [
        [67.038, 24.893],
        [67.044, 24.894],
        [67.055, 24.897],
        [67.06, 24.899],
        [67.065, 24.908],
        [67.068, 24.911],
        [67.077, 24.914],
        [67.079, 24.916],
        [67.08, 24.924],
        [67.082, 24.926],
        [67.089, 24.93],
        [67.09, 24.936],
        [67.087, 24.947],
      ]),
    ],
  },
  {
    id: "ORG-08",
    name: "Orangi Town",
    scope: "Road carpeting & retaining walls",
    district: "West",
    agency: "TMC Orangi",
    contractor: "West Paving Co.",
    status: "In progress",
    image: "jauhar",
    point: [66.984, 24.958],
    segments: [
      segment(
        "Orangi Road",
        54,
        22,
        "Apr 2027",
        "Northbound lane closed",
        "Use the parallel service street",
        [
          [66.929, 24.946],
          [66.938, 24.949],
          [66.95, 24.954],
          [66.968, 24.96],
          [66.978, 24.96],
          [66.984, 24.958],
          [66.995, 24.955],
          [67.014, 24.94],
          [67.018, 24.938],
          [67.02, 24.932],
          [67.032, 24.925],
        ],
      ),
    ],
  },
  {
    id: "CLF-09",
    name: "Clifton & Saddar",
    scope: "Heritage walk & park access",
    district: "South",
    agency: "KMC",
    contractor: "Civic Landscape Works",
    status: "In progress",
    image: "faisal",
    point: [67.035, 24.828],
    segments: [
      segment(
        "Teen Talwar",
        76,
        21,
        "Mar 2027",
        "Left lane closed for paving",
        "Boat Basin service road",
        [
          [67.015, 24.816],
          [67.023, 24.822],
          [67.026, 24.827],
          [67.035, 24.828],
          [67.033, 24.838],
          [67.028, 24.848],
        ],
      ),
    ],
  },
  {
    id: "HUB-10",
    name: "Hub River Road",
    scope: "Drainage & resurfacing",
    district: "Keamari",
    agency: "KMC",
    contractor: "West Paving Co.",
    status: "Delayed",
    image: "university",
    point: [66.949, 24.916],
    segments: [
      segment(
        "Baldia Junction",
        42,
        18,
        "Jul 2027",
        "One lane closed",
        "Follow the signed Baldia exit",
        [
          [66.913, 24.978],
          [66.918, 24.965],
          [66.925, 24.956],
          [66.949, 24.916],
          [66.971, 24.896],
          [66.98, 24.89],
          [66.986, 24.894],
          [66.994, 24.898],
          [67.002, 24.903],
          [67.013, 24.911],
        ],
      ),
    ],
  },
];
export const districts: District[] = ["Central", "East", "Keamari", "Korangi", "Malir", "South", "West"];
export const roads: FeatureCollection<
  LineString,
  { project: string; segment: number; name: string; progress: number | null }
> = {
  type: "FeatureCollection",
  features: projects.flatMap((p) =>
    p.segments.map((s, i) => ({
      type: "Feature" as const,
      properties: { project: p.id, segment: i, name: s.name, progress: s.progress },
      geometry: { type: "LineString" as const, coordinates: s.path },
    })),
  ),
};
export function average(all: (number | null)[]) {
  const values = all.filter((v) => v !== null);
  return values.length ? Math.round(values.reduce((a, b) => a + b, 0) / values.length) : 0;
}
/** Mean of the published segment figures, or null when there are none. */
export const completion = (p: Project) =>
  p.segments.some((s) => s.progress !== null) ? average(p.segments.map((s) => s.progress)) : null;
export const active = projects.filter((p) => p.status === "In progress" || p.status === "Delayed");
export const samples = projects.filter((p) => !p.report);
export const overall = average(samples.flatMap((p) => p.segments.map((s) => s.progress)));
export const projectById = (id: string) => projects.find((p) => p.id === id)!;
export const locations: { name: string; point: Point }[] = [
  ...landmarks.map((l) => ({ name: l.name, point: pointAt(eastbound, l.at) })),
  ...projects.map((p) => ({ name: p.name, point: p.point })),
  ...samples.flatMap((p) =>
    p.segments.map((s) => ({ name: s.name, point: s.path[Math.floor(s.path.length / 2)] })),
  ),
];
/** A name for a map point that says no more than is known: beside a landmark, near a place, or a bare pin. */
export function placeName(p: Point) {
  const road = onCorridor(p);
  if (road) {
    const close = Math.abs(road.landmark.at - road.along) < 60;
    return "University Road, " + (close ? "at " : "near ") + road.landmark.name;
  }
  const nearest = locations.reduce((a, b) => (metres(p, a.point) < metres(p, b.point) ? a : b));
  return metres(p, nearest.point) < 700 ? "Near " + nearest.name : "Pinned location";
}

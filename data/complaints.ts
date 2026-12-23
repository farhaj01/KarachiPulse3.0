import type { Point } from "./projects";
import type { Severity } from "./feed";

export const issueTypes = [
  "Broken Road / Pothole",
  "Open Manhole / Drainage Blockage",
  "Streetlight Outage",
  "Debris / Construction Hazard",
  "Traffic Bottleneck",
] as const;
export type IssueType = (typeof issueTypes)[number];
export const agencies: Record<IssueType, string> = {
  "Broken Road / Pothole": "Town Municipal Corporation",
  "Open Manhole / Drainage Blockage": "KW&SC",
  "Streetlight Outage": "KMC",
  "Debris / Construction Hazard": "Sindh Solid Waste Management",
  "Traffic Bottleneck": "Traffic Police",
};
export const stages = ["Submitted", "Assigned", "In Progress", "Resolved"] as const;
export type Stage = (typeof stages)[number];
export const severities: Severity[] = ["Low", "Moderate", "High"];
export type Report = {
  category: IssueType;
  location: string;
  point: Point;
  description: string;
  severity: Severity;
  photo?: string;
};
export type Complaint = Report & { id: string; created: string; status: Stage; votes: number };
export type Records = { tickets: Complaint[]; voted: string[] };
function sample(
  code: number,
  type: number,
  location: string,
  point: Point,
  description: string,
  severity: Severity,
  status: Stage,
  votes: number,
): Complaint {
  return {
    id: "KHI-2026-" + code,
    category: issueTypes[type],
    location,
    point,
    description,
    severity,
    status,
    votes,
    created: new Date(Date.UTC(2026, 11, 20 - (1048 - code), 9, code % 60)).toISOString(),
  };
}
export const samples: Complaint[] = [
  sample(
    1048,
    0,
    "University Road",
    [67.097, 24.918],
    "Deep pothole beside the bus stop on the NIPA approach.",
    "High",
    "Submitted",
    18,
  ),
  sample(
    1047,
    1,
    "Chatak Nala",
    [67.121, 24.908],
    "Plastic bags and rubble blocking the inlet near the bridge.",
    "High",
    "Assigned",
    32,
  ),
  sample(
    1046,
    2,
    "Shahrah-e-Faisal",
    [67.074, 24.864],
    "Four lights out along the service road towards Karsaz.",
    "Moderate",
    "In Progress",
    14,
  ),
  sample(
    1045,
    3,
    "Pehelwan Goth",
    [67.14, 24.9],
    "Construction gravel covers part of the pedestrian crossing.",
    "Moderate",
    "Assigned",
    8,
  ),
  sample(
    1044,
    4,
    "Hasan Square",
    [67.073, 24.901],
    "Bus pickup queue blocks the left turn during the evening rush.",
    "High",
    "In Progress",
    23,
  ),
  sample(
    1043,
    0,
    "Orangi Town",
    [66.984, 24.958],
    "The edge of the road has broken away near the market.",
    "Moderate",
    "Submitted",
    9,
  ),
  sample(
    1042,
    2,
    "Teen Talwar",
    [67.035, 24.828],
    "Lamp posts near the roundabout remain dark at night.",
    "Low",
    "Resolved",
    7,
  ),
  sample(
    1041,
    3,
    "Baldia Junction",
    [66.949, 24.916],
    "Broken pavement slabs left on the footpath.",
    "Low",
    "Assigned",
    5,
  ),
  sample(
    1040,
    1,
    "North Nazimabad",
    [67.038, 24.932],
    "Missing cover on the storm drain outside the school.",
    "High",
    "In Progress",
    27,
  ),
  sample(
    1039,
    4,
    "Qayyumabad Interchange",
    [67.081, 24.83],
    "Turning traffic backs up onto the exit ramp.",
    "Moderate",
    "Assigned",
    13,
  ),
  sample(
    1038,
    3,
    "Lyari Expressway",
    [67.012, 24.878],
    "Leftover concrete barriers block footpath access.",
    "Low",
    "Resolved",
    10,
  ),
  sample(
    1037,
    0,
    "Malir Expressway",
    [67.154, 24.874],
    "Uneven surface beside the entry ramp.",
    "Moderate",
    "In Progress",
    6,
  ),
  sample(
    1036,
    1,
    "Gulistan-e-Jauhar",
    [67.116, 24.901],
    "Standing water beside shops after drain overflow.",
    "Moderate",
    "Assigned",
    19,
  ),
  sample(
    1035,
    2,
    "Saddar",
    [67.027, 24.853],
    "A streetlight needs replacing next to the crossing.",
    "Low",
    "Submitted",
    4,
  ),
];
export function ticketId(existing: string[], now = new Date()) {
  const year = new Intl.DateTimeFormat("en", { year: "numeric", timeZone: "Asia/Karachi" }).format(now);
  const used = new Set(existing);
  const offset = crypto.getRandomValues(new Uint32Array(1))[0] % 10000;
  for (let i = 0; i < 10000; i++) {
    const id = "KHI-" + year + "-" + String((offset + i) % 10000).padStart(4, "0");
    if (!used.has(id)) return id;
  }
  return "KHI-" + year + "-" + crypto.randomUUID();
}
export function toggleVote(records: Records, id: string): Records {
  return {
    ...records,
    voted: records.voted.includes(id) ? records.voted.filter((v) => v !== id) : [...records.voted, id],
  };
}
export function readRecords(value: string | null): Records {
  if (!value) return { tickets: [], voted: [] };
  const record = JSON.parse(value);
  if (
    !Array.isArray(record?.tickets) ||
    !Array.isArray(record.voted) ||
    !record.voted.every((v: unknown) => typeof v === "string") ||
    !record.tickets.every(
      (t: Complaint) =>
        t &&
        issueTypes.includes(t.category) &&
        stages.includes(t.status) &&
        severities.includes(t.severity) &&
        typeof t.id === "string" &&
        typeof t.location === "string" &&
        typeof t.description === "string" &&
        Number.isFinite(t.votes) &&
        Array.isArray(t.point) &&
        t.point.length === 2 &&
        t.point.every(Number.isFinite) &&
        Number.isFinite(Date.parse(t.created)) &&
        (!t.photo || /^data:image\/(jpeg|webp|png);base64,/.test(t.photo)),
    )
  )
    throw Error("Invalid local records");
  return record;
}

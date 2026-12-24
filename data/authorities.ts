import type { Point } from "./projects";
import type { IssueType } from "./complaints";
import { onCorridor } from "./corridor.ts";

/** Contact details as published by each body, checked on 24 December 2026. */
export type Authority = {
  id: string;
  name: string;
  short: string;
  handles: string;
  phone: { label: string; dial: string };
  email?: string;
  whatsapp?: string;
  form?: string;
  note?: string;
  source: string;
};
export const authorities = {
  transkarachi: {
    id: "transkarachi",
    name: "TransKarachi grievance desk",
    short: "TransKarachi",
    handles: "Red Line construction, diversions, barriers, dust, temporary lanes",
    phone: { label: "021 111 544 278", dial: "+9221111544278" },
    email: "complaint.grm@transkarachi.pk",
    form: "https://transkarachi.pk/template-grm-form.php",
    note: "Accepts complaints about the project area within 100 metres of where you live or work.",
    source: "https://transkarachi.pk/template-grm-form.php",
  },
  kwsc: {
    id: "kwsc",
    name: "Karachi Water & Sewerage Corporation",
    short: "KW&SC",
    handles: "K-IV pipeline trenches, leaks, open manholes, blocked sewers",
    phone: { label: "1334", dial: "1334" },
    form: "https://complain.kwsc.gos.pk/",
    note: "No complaint email is published. The online form gives you a complaint number to track.",
    source: "https://complain.kwsc.gos.pk/",
  },
  traffic: {
    id: "traffic",
    name: "Karachi Traffic Police",
    short: "Traffic Police",
    handles: "Jams, wrong-way driving, unsafe or unsigned diversions",
    phone: { label: "1915", dial: "1915" },
    whatsapp: "923059266907",
    note: "Best for a problem happening right now. Updates are also on FM 88.6.",
    source:
      "https://nukta.com/karachi-road-closures-shahrah-e-faisal-shut-as-sindh-culture-day-rallies-head-to-boat-basin",
  },
  mayor: {
    id: "mayor",
    name: "Mayor of Karachi, KMC",
    short: "Mayor / KMC",
    handles: "Main roads, streetlights, storm drains, and any complaint left unanswered",
    phone: { label: "1339", dial: "1339" },
    email: "mayor@kmc.gos.pk",
    form: "https://kmc.gos.pk/speak-with-mayor/",
    note: "KMC’s site could not be opened to re-check this address. Call 1339 if the email bounces.",
    source: "https://kmc.gos.pk/contact-1/",
  },
  sswmb: {
    id: "sswmb",
    name: "Sindh Solid Waste Management Board",
    short: "SSWMB",
    handles: "Rubbish and debris away from the Red Line works",
    phone: { label: "021 99333702", dial: "+922199333702" },
    email: "info@sswmb.gos.pk",
    whatsapp: "923181030851",
    form: "https://sswmb.gos.pk/contact-us/",
    source: "https://sswmb.gos.pk/contact-us/",
  },
  kda: {
    id: "kda",
    name: "Karachi Development Authority",
    short: "KDA",
    handles: "KDA roads, underpasses and housing schemes",
    phone: { label: "021 99232401", dial: "+922199232401" },
    email: "info@kda.gos.pk",
    whatsapp: "923711164722",
    form: "http://cc.kda.gos.pk/",
    source: "https://www.kda.gos.pk",
  },
  ke: {
    id: "ke",
    name: "K-Electric",
    short: "K-Electric",
    handles: "Power cuts, exposed cables, sparking or fallen poles",
    phone: { label: "118", dial: "118" },
    email: "customer.care@ke.com.pk",
    whatsapp: "923480000118",
    source: "https://ke.com.pk/customer-services/contact-us/",
  },
  adb: {
    id: "adb",
    name: "Asian Development Bank, Red Line focal person",
    short: "ADB",
    handles: "Red Line complaints that TransKarachi has not resolved",
    phone: { label: "021 111 544 278", dial: "+9221111544278" },
    email: "prmcomplaintsfocal@adb.org",
    note: "ADB is a major lender to the Red Line. The phone number is TransKarachi’s.",
    source: "https://transkarachi.pk/template-grm-form.php",
  },
} satisfies Record<string, Authority>;
export type AuthorityId = keyof typeof authorities;

const usual: Record<IssueType, AuthorityId> = {
  "Broken Road / Pothole": "mayor",
  "Open Manhole / Drainage Blockage": "kwsc",
  "Streetlight Outage": "mayor",
  "Debris / Construction Hazard": "sswmb",
  "Traffic Bottleneck": "traffic",
  "Unsafe Diversion / Missing Signs": "traffic",
  "No Safe Pedestrian Crossing": "mayor",
  "Water Pipeline Trench / Leak": "kwsc",
  "Exposed Cable / Power Hazard": "ke",
};
/** Who should get a report: the body responsible first, then those worth copying in. */
export function routeReport(category: IssueType, point: Point): Authority[] {
  const place = onCorridor(point);
  let ids: AuthorityId[] = [usual[category]];
  if (place) {
    const site: AuthorityId = "transkarachi";
    if (category === "Traffic Bottleneck") ids = ["traffic", site];
    else if (category === "Unsafe Diversion / Missing Signs") ids = [site, "traffic"];
    else if (["mayor", "sswmb"].includes(ids[0])) ids = [site];
    else ids.push(site);
    // K-IV crews hold the road between Hassan Square and NIPA until the pipes are handed over.
    if (place.stretch?.owner === "kwsc" && !ids.includes("kwsc")) ids.splice(1, 0, "kwsc");
  }
  if (!ids.includes("mayor")) ids.push("mayor");
  return ids.map((id) => authorities[id]);
}

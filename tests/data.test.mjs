import test from "node:test";
import assert from "node:assert/strict";
import {
  complaintMessage,
  issueTypes,
  samples,
  ticketId,
  readRecords,
  toggleVote,
} from "../data/complaints.ts";
import { authorities, routeReport } from "../data/authorities.ts";
import {
  daysBetween,
  landmarks,
  lanes,
  onCorridor,
  stretches,
  trip,
  workById,
  workPoint,
  works,
} from "../data/corridor.ts";
import { eastbound } from "../data/corridor-geometry.ts";
import { metres, pointAt } from "../lib/geo.ts";
import { parseFeed, selectNews, topicOf } from "../lib/news.ts";
import { completion, projects, roads, placeName, samples as sampleProjects } from "../data/projects.ts";
import { projector, inCity, origin } from "../lib/camera.ts";

test("Map features identify their segments and districts", () => {
  assert.equal(new Set(projects.map((p) => p.id)).size, projects.length);
  assert.equal(roads.features.length, projects.flatMap((p) => p.segments).length);
  for (const { geometry, properties } of roads.features) {
    const segment = projects.find((p) => p.id === properties.project).segments[properties.segment];
    assert.equal(properties.name, segment.name);
    assert.ok(geometry.coordinates.every(inCity));
    assert.ok(properties.progress === null || (properties.progress >= 0 && properties.progress <= 100));
  }
  assert.equal(completion(projects.find((p) => p.id === "BRT-01")), null);
  assert.ok(sampleProjects.every((p) => !p.report));
});
test("Perspective projection is reversible", () => {
  for (const pitch of [0, 48]) {
    const p = projector({ center: origin, width: 920, height: 525, pitch, zoom: 11 });
    for (const { point } of projects) {
      const pos = p.unproject(...p.project(point));
      assert.ok(pos.every((v, i) => Math.abs(v - point[i]) < 1e-8));
    }
  }
});
test("Ticket IDs use the Karachi calendar and avoid collisions", () => {
  const ids = samples.map((t) => t.id);
  for (let i = 0; i < 250; i++) {
    const id = ticketId(ids, new Date("2026-12-31T20:00:00Z"));
    assert.match(id, /^KHI-2027-\d{4}$/);
    assert.ok(!ids.includes(id));
    ids.push(id);
  }
});
test("Storage validation and votes survive a round trip", () => {
  const previous = { tickets: samples, voted: [] };
  const next = toggleVote(previous, samples[0].id);
  assert.equal(next.voted.length, 1);
  assert.deepEqual(toggleVote(readRecords(JSON.stringify(next)), samples[0].id), previous);
  assert.throws(() => readRecords('{"tickets":[{}],"voted":[]}'));
});

test("University Road stretches join up and every entry is sourced", () => {
  assert.equal(stretches[0].span[0], 0);
  stretches.slice(1).forEach((w, i) => assert.equal(w.span[0], stretches[i].span[1]));
  for (const w of works) {
    assert.ok(w.sources.length, w.id);
    assert.ok(w.sources.every((s) => s.url.startsWith("https://") && !Number.isNaN(Date.parse(s.date))));
    assert.ok(
      w.sources.some((s) => s.date === w.reported),
      w.id + " cites its newest report",
    );
  }
});
test("Each carriageway runs in its own direction of travel", () => {
  for (const lane of lanes) {
    const [from, to] = workById(lane.work).span.map((m) => pointAt(eastbound, m));
    const start = lane.side === "east" ? from : to;
    assert.ok(metres(lane.path[0], start) < 150, lane.work + " " + lane.side);
  }
  const closed = lanes.filter((l) => l.condition === "Closed");
  assert.deepEqual(
    closed.map((l) => [l.work, l.side]),
    [["hassan-nipa", "east"]],
  );
});
test("A trip lists works in order and for the right side", () => {
  const at = (name) => landmarks.find((l) => l.name === name).at;
  const condition = (list) => list.find((s) => s.work.id === "hassan-nipa").condition;
  const out = trip(at("Jail Chowrangi"), at("Mosamiyat"));
  const back = trip(at("Mosamiyat"), at("Jail Chowrangi"));
  assert.equal(condition(out), "Closed");
  assert.equal(condition(back), "Two-way");
  assert.ok(out[0].work.span[0] <= out.at(-1).work.span[0]);
  assert.ok(back[0].work.span[0] >= back.at(-1).work.span[0]);
});
test("Deadline days follow the Karachi calendar", () => {
  // 20:00 UTC is already the next day in Karachi.
  assert.equal(daysBetween("2026-12-31", Date.parse("2026-12-24T18:59:00Z")), -7);
  assert.equal(daysBetween("2026-12-31", Date.parse("2026-12-24T20:00:00Z")), -6);
  assert.equal(daysBetween("2026-12-31", Date.parse("2027-01-01T08:00:00Z")), 1);
});
test("Reports reach the responsible body and always the Mayor", () => {
  const closure = workPoint(workById("hassan-nipa"));
  const names = (category, point) => routeReport(category, point).map((a) => a.id);
  assert.deepEqual(names("Unsafe Diversion / Missing Signs", closure), [
    "transkarachi",
    "kwsc",
    "traffic",
    "mayor",
  ]);
  assert.deepEqual(names("Water Pipeline Trench / Leak", closure), ["kwsc", "transkarachi", "mayor"]);
  assert.deepEqual(names("Broken Road / Pothole", [67.03, 24.82]), ["mayor"]);
  for (const type of issueTypes)
    for (const point of [closure, [67.03, 24.82]]) {
      const list = names(type, point);
      assert.ok(list.includes("mayor"));
      assert.equal(new Set(list).size, list.length);
    }
  assert.ok(Object.values(authorities).every((a) => a.phone.dial && a.source.startsWith("http")));
  assert.equal(onCorridor([67.03, 24.82]), undefined);
  assert.match(placeName(closure), /^University Road, near /);
});
test("The complaint message carries what an authority needs", () => {
  const { subject, body } = complaintMessage(samples[0], "Test desk");
  assert.ok(subject.includes(samples[0].id));
  assert.ok(body.includes("maps?q=24.90800,67.12100") && body.includes(samples[0].description));
});
const feed = (...items) =>
  "<rss><channel>" +
  items
    .map(
      ([title, link, date, about = ""]) =>
        `<item><title><![CDATA[${title}]]></title><link>${link}</link><description>${about}</description><pubDate>${date}</pubDate></item>`,
    )
    .join("") +
  "</channel></rss>";
test("News keeps recent Karachi stories once and drops the rest", () => {
  const now = Date.parse("2026-12-24T12:00:00Z");
  const today = "Thu, 24 Dec 26 08:00:00 +0500";
  const raw = parseFeed(
    feed(
      ["Karachi&#8217;s University Road closed for pipeline work", "https://a.test/1", today],
      ["University Road in Karachi closed for the pipeline work", "https://b.test/1", today],
      ["Lahore traffic police announce diversions", "https://a.test/2", today],
      ["Karachi gold rate today", "https://a.test/3", today],
      ["Karachi rain floods Saddar", "https://a.test/4", "Tue, 01 Dec 2026 08:00:00 +0500"],
      ["Karachi script link", "javascript:alert(1)", today],
      ["Karachi <b>K-Electric</b> power outage in Orangi", "https://a.test/5", today],
    ),
  ).map((i) => ({ ...i, source: "Test" }));
  const items = selectNews(raw, now);
  assert.deepEqual(
    items.map((i) => i.url),
    ["https://a.test/1", "https://a.test/5"],
  );
  assert.ok(items[0].corridor && items[0].title.includes("\u2019"));
  assert.equal(items[1].title, "Karachi K-Electric power outage in Orangi");
  assert.equal(items[1].topic, "Utilities");
  assert.equal(items[1].place.name, "Orangi Town");
  assert.equal(topicOf("Two killed in Karachi dumper accident"), "Safety");
});

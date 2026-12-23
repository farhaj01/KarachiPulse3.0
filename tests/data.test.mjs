import test from "node:test";
import assert from "node:assert/strict";
import { agencies, issueTypes, samples, ticketId, readRecords, toggleVote } from "../data/complaints.ts";
import { projects, roads, districts, overall } from "../data/projects.ts";
import { projector, inCity, origin } from "../lib/camera.ts";

test("Map features identify their segments and districts", () => {
  assert.deepEqual(new Set(projects.map((p) => p.district)), new Set(districts));
  assert.equal(new Set(projects.map((p) => p.id)).size, projects.length);
  assert.equal(roads.features.length, projects.flatMap((p) => p.segments).length);
  for (const { geometry, properties } of roads.features) {
    const segment = projects.find((p) => p.id === properties.project).segments[properties.segment];
    assert.equal(properties.name, segment.name);
    assert.ok(geometry.coordinates.every(inCity));
    assert.ok(properties.progress >= 0 && properties.progress <= 100);
  }
  assert.equal(overall, 65);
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
  assert.deepEqual(Object.keys(agencies), [...issueTypes]);
});
test("Storage validation and votes survive a round trip", () => {
  const previous = { tickets: samples, voted: [] };
  const next = toggleVote(previous, samples[0].id);
  assert.equal(next.voted.length, 1);
  assert.deepEqual(toggleVote(readRecords(JSON.stringify(next)), samples[0].id), previous);
  assert.throws(() => readRecords('{"tickets":[{}],"voted":[]}'));
});

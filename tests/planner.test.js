import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { solve, compare, verifyReceipt, time } from "../web/planner.js";
import { createDesk } from "../web/state.js";
import { registerReads } from "../web/tools.js";
const seed = () => JSON.parse(readFileSync("web/example.json"));
test("cancellation recovers all ten via two changes", () => {
  const { plan, initial, kept, recovered } = compare(seed(), [0]);
  assert.deepEqual(
    initial.trips.map((t) => t.driver),
    [0, 1, 2],
  );
  assert.deepEqual(
    plan.trips.map((t) => t.driver),
    [1, 3, 2],
  );
  assert.deepEqual([kept, recovered, plan.crates], [14, 10, 24]);
  assert.equal(time(plan.trips[0].finish), "17:55");
});
test("one minute less loses art and leaves the other two trips", () => {
  const b = seed();
  b.groups[0].close--;
  assert.equal(solve(b, [0]).crates, 14);
});
test("wait for recipient opening, include unloading", () => {
  const b = seed();
  b.groups[0].open = 1069;
  b.drivers[0].end = 1075;
  b.drivers[1].start = 1051; // Dev can carry notebooks but would miss the art deadline.
  assert.equal(solve(b).trips[0].finish, 1074);
});
test("board change invalidates approval and stale reviews", () => {
  const d = createDesk(seed()),
    s = d.read();
  const r = d.approve(s.revision);
  assert.ok(verifyReceipt(r));
  r.plan.crates = 99;
  assert.equal(verifyReceipt(r), false);
  d.toggle(0);
  assert.equal(d.read().approved, null);
  assert.throws(() => d.approve(s.revision));
});
test("an empty roster cannot issue a receipt", () => {
  const d = createDesk(seed());
  for (let i = 0; i < 4; i++) d.toggle(i);
  assert.equal(d.read().plan.crates, 0);
  assert.throws(() => d.approve(d.read().revision));
});
test("bridge exposes only example reads and simulation has no side effect", () => {
  const tools = {},
    d = createDesk(seed());
  registerReads({ register: (t) => (tools[t.name] = t) }, d, true);
  assert.equal(Object.keys(tools).length, 3);
  assert.ok(
    Object.values(tools).every(
      (t) => t.effect === "read" && t.availability === "bridge",
    ),
  );
  assert.equal(tools.compare_absence.execute({ driver: "Maya" }).recovered, 10);
  assert.equal(
    tools.inspect_options.execute({ supply: "Art supplies" }).length,
    12,
  );
  assert.equal(tools.read_board.execute().revision, 1);
});
for (const [k, field, v] of [
  ["drivers", "capacity", -1],
  ["drivers", "end", 1440],
  ["lots", "count", 0],
  ["lots", "name", "<img>"],
  ["lots", "ready", 1100],
  ["groups", "accepts", [4]],
  ["groups", "travel", 1.5],
  ["groups", "name", ""],
]) {
  test("reject invalid " + k + " " + field, () => {
    const b = seed();
    b[k][0][field] = v;
    assert.throws(() => solve(b));
  });
}
// Independent brute force oracle. Enumerate every trip choice without the DP or inspect().
function oracle(b, off, i = 0, people = [], dest = []) {
  if (i === b.lots.length) return [0, 0, 0];
  let best = oracle(b, off, i + 1, people, dest);
  const l = b.lots[i];
  for (const [j, g] of b.groups.entries())
    for (const [k, d] of b.drivers.entries()) {
      if (
        people.includes(k) ||
        dest.includes(j) ||
        off.includes(k) ||
        !g.accepts.includes(i) ||
        Math.min(g.limit, d.capacity) < l.count
      )
        continue;
      const leave = Math.max(d.start, l.ready) + 5,
        end = Math.max(g.open, leave + g.travel) + 5;
      if (leave > l.close || end > Math.min(g.close, d.end)) continue;
      const [c, n, m] = oracle(b, off, i + 1, [...people, k], [...dest, j]);
      const a = [l.count + c, n + 1, m - end];
      if (
        a[0] > best[0] ||
        (a[0] === best[0] &&
          (a[1] > best[1] || (a[1] === best[1] && a[2] > best[2])))
      )
        best = a;
    }
  return best;
}
test("all 16 absence patterns across 64 seeded boards match brute force", () => {
  let rng = 42;
  const random = (n) =>
    (rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0) % n;
  for (let trial = 0; trial < 64; trial++) {
    const b = seed();
    if (trial)
      for (const g of b.groups) {
        g.accepts = [0, 1, 2].filter(() => random(3) > 0);
        if (!g.accepts.length) g.accepts = [0];
        g.limit = 5 + random(7);
        g.close = 1050 + random(70);
        g.travel = 5 + random(21);
      }
    for (let mask = 0; mask < 16; mask++) {
      const off = [0, 1, 2, 3].filter((i) => mask & (1 << i)),
        p = solve(b, off);
      assert.deepEqual(
        [
          p.crates,
          p.trips.length,
          -p.trips.reduce((n, t) => n + t.finish, 0) || 0,
        ],
        oracle(b, off),
      );
      for (const field of ["lot", "group", "driver"])
        assert.equal(
          new Set(p.trips.map((t) => t[field])).size,
          p.trips.length,
        );
    }
  }
});

import { time, compare, inspect } from "./planner.js";
export const label = { type: "string", minLength: 1, maxLength: 40 };
export function action(
  name,
  description,
  properties,
  execute,
  effect = "read",
) {
  return {
    name,
    description,
    inputSchema: {
      type: "object",
      properties,
      required: Object.keys(properties),
      additionalProperties: false,
    },
    effect,
    execute,
  };
}
export function describe(b, p) {
  return {
    crates: p.crates,
    total: p.total,
    trips: p.trips.map((t) => ({
      supply: b.lots[t.lot].name,
      crates: t.count,
      driver: b.drivers[t.driver].name,
      recipient: b.groups[t.group].name,
      pickup: time(t.pickup),
      unload: time(t.arrive),
      finish: time(t.finish),
    })),
    unmatched: p.unmatched.map((t) => ({
      supply: b.lots[t.lot].name,
      reason: t.reason,
    })),
  };
}
export function options(b, absent, i) {
  return b.groups.flatMap((g) =>
    b.drivers.map((d, k) => {
      const r = inspect(b.lots[i], g, d, i);
      if (absent.includes(k)) r.reasons.unshift("Unavailable");
      return {
        recipient: g.name,
        driver: d.name,
        pickup: time(r.pickup),
        finish: time(r.finish),
        reasons: r.reasons,
      };
    }),
  );
}
export function registerReads(registry, desk, remote = false) {
  const add = (...args) =>
    registry.register({
      ...action(...args),
      ...(remote ? { availability: "bridge", callerOrigins: ["*"] } : {}),
    });
  add(
    "read_board",
    "Read event facts, local plan, volunteer windows and revision. A peer gets only the public example.",
    {},
    () => {
      const { board: b, revision, absent, plan, approved } = desk.read();
      return {
        scope: remote ? "public example" : "local planning session",
        event: b.event,
        source: b.source,
        revision,
        approved: !!approved,
        drivers: b.drivers.map((d, i) => ({
          name: d.name,
          capacity: d.capacity,
          start: time(d.start),
          end: time(d.end),
          available: !absent.includes(i),
        })),
        offers: b.lots.map((l) => ({
          name: l.name,
          count: l.count,
          ready: time(l.ready),
          close: time(l.close),
        })),
        groups: b.groups.map((g) => ({
          name: g.name,
          accepts: g.accepts.map((i) => b.lots[i].name),
          limit: g.limit,
          travelMinutes: g.travel,
          open: time(g.open),
          close: time(g.close),
        })),
        ...describe(b, plan),
      };
    },
  );
  add(
    "compare_absence",
    "Preview a cancellation by exact driver name with no change to the board. Kept means original crates still covered without reassigning trips.",
    { driver: label },
    ({ driver }) => {
      const { board: b, absent } = desk.read(),
        i = b.drivers.findIndex((d) => d.name === driver);
      if (i < 0)
        return { ok: false, reason: "Read the board for exact driver names." };
      const { kept, recovered, plan, initial } = compare(b, [
        ...new Set([...absent, i]),
      ]);
      return {
        kept,
        recovered,
        initial: describe(b, initial),
        proposed: describe(b, plan),
      };
    },
  );
  add(
    "inspect_options",
    "Check all driver and recipient combinations for a supply. An empty reasons list means individually feasible before competing assignments.",
    { supply: label },
    ({ supply }) => {
      const { board: b, absent } = desk.read(),
        i = b.lots.findIndex((l) => l.name === supply);
      return i < 0
        ? { ok: false, reason: "Read the board for exact lot names." }
        : options(b, absent, i);
    },
  );
}

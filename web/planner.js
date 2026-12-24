// Minutes since midnight, one local day. Crates travel in indivisible lots.
export const time = (m) =>
  [Math.floor(m / 60), m % 60].map((x) => String(x).padStart(2, "0")).join(":");
function check(ok, msg) {
  if (!ok) throw Error(msg);
}
export function validate(b) {
  const int = (x, min = 0, max = 1439) =>
    Number.isInteger(x) && x >= min && x <= max;
  const label = (s) =>
    typeof s === "string" &&
    s.trim() === s &&
    s.length > 0 &&
    s.length <= 40 &&
    !/[<>\x00-\x1f]/.test(s);
  check(
    label(b?.event) && label(b.source),
    "Use a short event and pickup name.",
  );
  for (const [k, max] of [
    ["lots", 6],
    ["groups", 6],
    ["drivers", 8],
  ]) {
    const list = b[k],
      seen = new Set();
    check(
      Array.isArray(list) && int(list.length, 1, max),
      "Expected 1–" + max + " " + k + ".",
    );
    for (const x of list) {
      check(
        label(x?.name) && !seen.has(x.name.toLowerCase()),
        "Use distinct short names within " + k + ".",
      );
      seen.add(x.name.toLowerCase());
      const [start, end, count] =
        k === "drivers"
          ? [x.start, x.end, x.capacity]
          : k === "lots"
            ? [x.ready, x.close, x.count]
            : [x.open, x.close, x.limit];
      check(
        int(start) && int(end) && start <= end && int(count, 1, 1000),
        "Check times and positive counts for " + x.name + ".",
      );
      if (k === "groups")
        check(
          int(x.travel, 1, 240) &&
            Array.isArray(x.accepts) &&
            int(x.accepts.length, 1, b.lots.length) &&
            x.accepts.every((i) => int(i, 0, b.lots.length - 1)),
          "Check travel time and lot IDs for " + x.name + ".",
        );
    }
  }
  return b;
}
export function inspect(l, g, d, i) {
  const pickup = Math.max(l.ready, d.start),
    arrive = Math.max(g.open, pickup + 5 + g.travel),
    finish = arrive + 5;
  const reasons = [];
  if (!g.accepts.includes(i)) reasons.push("Different supply requested");
  if (g.limit < l.count) reasons.push("Recipient limit is " + g.limit);
  if (d.capacity < l.count)
    reasons.push("Vehicle holds " + d.capacity + " crates");
  if (pickup + 5 > l.close) reasons.push("Loading ends after pickup closes");
  if (finish > g.close) reasons.push("Handoff ends after recipient closes");
  if (finish > d.end) reasons.push("Shift ends before unloading");
  return { pickup, arrive, finish, reasons };
}
export function solve(board, absent = []) {
  const { lots, groups, drivers } = validate(board);
  check(
    Array.isArray(absent) &&
      absent.every((i) => Number.isInteger(i) && drivers[i]),
    "Unknown volunteer.",
  );
  const options = lots.map((lot, i) =>
    groups.flatMap((g, j) =>
      drivers.flatMap((d, k) => {
        if (absent.includes(k)) return [];
        const { pickup, arrive, finish, reasons } = inspect(lot, g, d, i);
        return reasons.length
          ? []
          : [
              {
                lot: i,
                group: j,
                driver: k,
                pickup,
                arrive,
                finish,
                count: lot.count,
              },
            ];
      }),
    ),
  );
  // Search the remaining lots once per pair of recipient and driver masks.
  const cache = new Map();
  function best(i, g, d) {
    if (i === lots.length) return { crates: 0, trips: [], endSum: 0 };
    const key = [i, g, d].join("/");
    if (cache.has(key)) return cache.get(key);
    let top = best(i + 1, g, d);
    for (const t of options[i]) {
      const recipient = 1 << t.group,
        person = 1 << t.driver;
      if (g & recipient || d & person) continue;
      const rest = best(i + 1, g | recipient, d | person);
      const c = {
        crates: t.count + rest.crates,
        trips: [t, ...rest.trips],
        endSum: t.finish + rest.endSum,
      };
      if (
        c.crates > top.crates ||
        (c.crates === top.crates &&
          (c.trips.length > top.trips.length ||
            (c.trips.length === top.trips.length && c.endSum < top.endSum)))
      )
        top = c;
    }
    cache.set(key, top);
    return top;
  }
  const { crates, trips } = best(0, 0, 0);
  const unmatched = lots.flatMap((lot, i) =>
    trips.some((t) => t.lot === i)
      ? []
      : [
          {
            lot: i,
            reason: options[i].length
              ? "Compatible trip needed by another lot"
              : "No available trip fits all constraints",
          },
        ],
  );
  return {
    crates,
    total: lots.reduce((n, x) => n + x.count, 0),
    trips,
    unmatched,
    feasible: options.flat().length,
  };
}
export function compare(board, absent) {
  const initial = solve(board),
    plan = solve(board, absent);
  const kept = initial.trips
    .filter((t) => !absent.includes(t.driver))
    .reduce((n, t) => n + t.count, 0);
  return { initial, plan, kept, recovered: plan.crates - kept };
}
export function verifyReceipt(data) {
  if (data?.schema !== "recrate/1") return false;
  return (
    JSON.stringify(solve(data.board, data.absent)) === JSON.stringify(data.plan)
  );
}

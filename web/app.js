import { desk, example } from "./session.js";
import { time, verifyReceipt } from "./planner.js";
import { drawMap, colors } from "./map.js";
import { options, describe } from "./tools.js";
const $ = (id) => document.getElementById(id);
const esc = (x) =>
  String(x)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
let custom = false;
function modal(title, html) {
  $("heading").textContent = title;
  $("content").innerHTML = html;
  $("error").textContent = "";
  if (!$("modal").open) $("modal").showModal();
  $("modal").scrollTop = 0;
}
$("close").onclick = () => $("modal").close();
function save(name, obj) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(obj, null, 2)], { type: "application/json" }),
  );
  a.download = name + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
function render() {
  const {
    board: b,
    plan: p,
    absent,
    initial,
    revision,
    kept,
    recovered,
    approved,
  } = desk.read();
  $("event").textContent = b.event;
  $("mode").textContent = custom ? "LOCAL EVENT" : "EXAMPLE EVENT";
  $("subtitle").textContent =
    "Pickup at " + b.source + "   ·   One trip per volunteer   ·   Local time";
  $("rev").textContent = approved
    ? "APPROVED"
    : "DRAFT / " + String(revision).padStart(2, "0");
  $("approve").textContent = approved ? "Save receipt ↓" : "Review plan →";
  $("approve").disabled = !p.trips.length;
  const metric = (n, l) =>
    "<div><strong>" + n + "</strong><span>" + l + "</span></div>";
  $("headline").innerHTML =
    metric(p.crates + "<em> / " + p.total + "</em>", "Crates matched") +
    metric(p.trips.length, "Groups served") +
    metric(p.total - p.crates, "Unassigned crates") +
    (absent.length
      ? "<aside><b>" +
        kept +
        " → " +
        p.crates +
        " crates</b><br>" +
        recovered +
        " recovered by replanning</aside>"
      : "<aside><b>Test a cancellation</b><br>Switch off " +
        esc(b.drivers[0].name) +
        " below to replan.</aside>");
  $("map").innerHTML = drawMap(b, p);
  $("available").textContent =
    b.drivers.length - absent.length + " of " + b.drivers.length + " available";
  $("roster").innerHTML = b.drivers
    .map(
      (d, i) =>
        '<button data-driver="' +
        i +
        '" aria-pressed="' +
        !absent.includes(i) +
        '"><b>' +
        esc(d.name) +
        "</b><i></i><span>" +
        time(d.start) +
        "–" +
        time(d.end) +
        "</span><span>" +
        (absent.includes(i) ? "Unavailable" : d.capacity + " crates") +
        "</span></button>",
    )
    .join("");
  $("trips").innerHTML = b.lots
    .map((l, i) => {
      const t = p.trips.find((x) => x.lot === i),
        old = initial.trips.find((x) => x.lot === i);
      const changed = t && old && t.driver !== old.driver;
      return (
        '<button class="trip" data-lot="' +
        i +
        '"><span class="num" style="background:' +
        colors[i] +
        '">' +
        (i + 1) +
        '</span><span class="grow"><b>' +
        esc(l.name) +
        "</b><span>" +
        (t
          ? esc(b.groups[t.group].name) +
            " &nbsp;·&nbsp; " +
            (changed
              ? "<s>" + esc(b.drivers[old.driver].name) + "</s> → "
              : "") +
            esc(b.drivers[t.driver].name)
          : "No assignment") +
        '</span><span class="timing">' +
        (t
          ? "Load " +
            time(t.pickup) +
            " &nbsp; → &nbsp; Finish " +
            time(t.finish) +
            (t.finish === b.groups[t.group].close
              ? " &nbsp;·&nbsp; At close"
              : "")
          : esc(p.unmatched.find((x) => x.lot === i).reason)) +
        "</span></span><strong>" +
        l.count +
        " <small>crates</small></strong> ›</button>"
      );
    })
    .join("");
  $("hint").innerHTML =
    "<b>" +
    p.feasible +
    " feasible combinations</b><p>Open a handoff to see why each driver fits or falls short. Times include five minutes each for loading and unloading.</p>";
}
$("roster").onclick = (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  desk.toggle(+el.dataset.driver);
  render();
  $("roster").children[+el.dataset.driver].focus({ preventScroll: true });
};
$("trips").onclick = (e) => {
  const el = e.target.closest("button");
  if (!el) return;
  const i = +el.dataset.lot,
    { board: b, absent, plan } = desk.read(),
    l = b.lots[i],
    t = plan.trips.find((x) => x.lot === i);
  let html =
    "<p>" +
    l.count +
    " crates · load at " +
    esc(b.source) +
    " between " +
    time(l.ready) +
    " and " +
    time(l.close) +
    ".</p>";
  const rows = options(b, absent, i);
  for (const [j, g] of b.groups.entries()) {
    html +=
      "<h3>" +
      esc(g.name) +
      "</h3><p>" +
      time(g.open) +
      "–" +
      time(g.close) +
      " · " +
      g.travel +
      " min drive · limit " +
      g.limit +
      "</p>";
    if (!g.accepts.includes(i)) {
      html += "<p>Requests other supplies.</p>";
      continue;
    }
    html += rows
      .filter((r) => r.recipient === g.name)
      .map(
        (r) =>
          '<div class="audit"><b>' +
          esc(r.driver) +
          "</b> " +
          (r.reasons.length
            ? esc(r.reasons.join(" · "))
            : (t?.group === j && b.drivers[t.driver].name === r.driver
                ? "Selected"
                : "Feasible") +
              " · " +
              r.pickup +
              "–" +
              r.finish) +
          "</div>",
      )
      .join("");
  }
  modal(
    l.name,
    html +
      "<p>Recrate maximizes crates first, then groups served, then favors earlier finishes. Each group gets at most one intact lot.</p>",
  );
};
$("approve").onclick = () => {
  const { board: b, revision, approved, plan } = desk.read();
  if (approved) return save("recrate-" + revision, approved);
  modal(
    "Review handoffs",
    "<p>Revision " +
      revision +
      " · " +
      esc(b.event) +
      " · " +
      esc(b.source) +
      "</p>" +
      describe(b, plan)
        .trips.map(
          (t) =>
            '<div class="audit"><b>' +
            esc(t.driver) +
            " → " +
            esc(t.recipient) +
            "</b><br>" +
            esc(t.supply) +
            " · " +
            t.crates +
            " crates<br>Load " +
            t.pickup +
            " · Unload " +
            t.unload +
            " · Finish " +
            t.finish +
            "</div>",
        )
        .join("") +
      "<p>" +
      (plan.total - plan.crates) +
      ' unassigned crates. Approval creates a local receipt with the full board. Nothing is sent. Check availability directly before dispatch.</p><button id="confirm" class="solid">Approve locally</button>',
  );
  $("confirm").onclick = () => {
    try {
      desk.approve(revision);
      render();
      $("modal").close();
    } catch (e) {
      $("error").textContent = e.message;
    }
  };
};
function replace(b, isCustom) {
  desk.update(b);
  custom = isCustom;
  render();
  $("modal").close();
  location.hash = "dispatch";
}
$("reset").onclick = () => replace(example, false);
$("edit").onclick = () => {
  const { board: b } = desk.read();
  const input = (key, label, value, type = "text") =>
    "<label>" +
    label +
    '<input required name="' +
    key +
    '" type="' +
    type +
    '" ' +
    (type === "text"
      ? 'maxlength="40"'
      : type === "number"
        ? 'min="1" max="1000"'
        : "") +
    ' value="' +
    esc(type === "time" ? time(value) : value) +
    '"></label>';
  let html =
    '<p>Use aliases. Times are local on one day. Saving resets availability and approval.</p><form id="editform">' +
    input("event", "Event", b.event) +
    input("source", "Pickup", b.source);
  for (const [k, attrs] of [
    ["lots", ["count", "ready", "close"]],
    ["drivers", ["capacity", "start", "end"]],
    ["groups", ["limit", "open", "close", "travel"]],
  ]) {
    html +=
      "<h3>" +
      { lots: "Donations", drivers: "Volunteers", groups: "Recipients" }[k] +
      "</h3>";
    b[k].forEach((item, i) => {
      html +=
        '<div class="fields">' +
        input(k + i + "name", "Name", item.name) +
        attrs
          .map((a) =>
            input(
              k + i + a,
              a === "travel" ? "Drive min" : a,
              item[a],
              ["count", "capacity", "limit", "travel"].includes(a)
                ? "number"
                : "time",
            ),
          )
          .join("") +
        "</div>";
      if (k === "groups")
        html +=
          "<label>Accepts lot numbers (1 to " +
          b.lots.length +
          ', comma separated)<input required name="accept' +
          i +
          '" value="' +
          item.accepts.map((n) => n + 1).join(",") +
          '"></label>';
    });
  }
  modal(
    "Edit event",
    html +
      '<p>Import JSON in Toolkit to change the number of lots, groups or volunteers.</p><button class="solid">Save & replan</button></form>',
  );
  $("editform").onsubmit = (e) => {
    e.preventDefault();
    const f = new FormData(e.target),
      updated = {
        event: f.get("event").trim(),
        source: f.get("source").trim(),
      };
    for (const k of ["lots", "drivers", "groups"])
      updated[k] = b[k].map((row, i) => {
        const x = {};
        for (const key of Object.keys(row)) {
          const v = f.get(k + i + key);
          if (key === "accepts")
            x[key] = f
              .get("accept" + i)
              .split(",")
              .map((n) => Number(n) - 1);
          else if (key === "name") x.name = v.trim();
          else if (v?.includes(":"))
            x[key] = Number(v.slice(0, 2)) * 60 + Number(v.slice(3));
          else if (v != null) x[key] = Number(v);
        }
        return x;
      });
    try {
      replace(updated, true);
    } catch (e) {
      $("error").textContent = e.message;
    }
  };
};
$("export").onclick = () => save("recrate-board", desk.read().board);
for (const k of ["import", "verify"])
  $(k).onclick = () => {
    $("file").value = "";
    $("file").onchange = async () => {
      const file = $("file").files[0];
      if (!file) return;
      try {
        if (file.size > 100000) throw Error("Choose a JSON file under 100 KB.");
        const data = JSON.parse(await file.text());
        if (k === "import") {
          replace(data, true);
          return;
        }
        if (!verifyReceipt(data))
          throw Error("The plan does not match the replay.");
        modal(
          "Replay matched",
          "<p>All " +
            data.plan.trips.length +
            " assignments match a fresh calculation with the included inputs. This checks consistency only. It cannot prove who approved it or whether a trip happened.</p>",
        );
      } catch (e) {
        modal("File rejected", "<p>" + esc(e.message) + "</p>");
      }
    };
    $("file").click();
  };
window.addEventListener("replanned", render);
render();
try {
  const { boot } = await import("./runtime/index.js");
  const base = new URL("./", import.meta.url);
  const { engine } = await boot("#agent-app", {
    originUrl: base.href,
    sandboxWorkerUrl: new URL("runtime/sandbox-worker.js", base).href,
  });
  $("status").textContent =
    "Three agents connected. Bring your own model key for chat. The board works without one.";
  const { attachDrill } = await import("./drill.js");
  attachDrill({ engine, desk, modal, esc });
} catch (e) {
  $("status").textContent = "Chat unavailable. The local board still works.";
  console.error(e);
}

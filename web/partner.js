import { ActionRegistry } from "./runtime/actions.js";
import { registerRemoteActions } from "./runtime/action-transport.js";
const $ = (id) => document.getElementById(id);
// The test runner serves an independent copy of the partner page on a second port.
const base =
  location.origin === "http://127.0.0.1:4193"
    ? "http://127.0.0.1:4192"
    : "https://aniketgrimdall-cell.github.io/recrate";
$("where").textContent =
  "Caller " +
  location.origin +
  " → " +
  base +
  " · " +
  (new URL(base).origin === location.origin ? "same origin" : "cross origin");
$("connect").onclick = async () => {
  $("out").textContent = "Reading public tools…";
  $("evidence").textContent = "";
  $("connect").disabled = true;
  try {
    const response = await fetch(base + "/agent-manifest.json", {
      credentials: "omit",
      redirect: "error",
    });
    if (!response.ok) throw Error("Manifest unavailable.");
    const manifest = await response.json();
    const scope = { base, network: "recrate" };
    if (
      !manifest.networks.some((n) => n.name === scope.network) ||
      manifest.actions.bridge !== "./bridge/action-bridge.html"
    )
      throw Error("Unsupported partner manifest.");
    const registry = new ActionRegistry();
    await registerRemoteActions(registry, scope, manifest);
    const catalog = registry.catalog(scope);
    if (catalog.length !== 3 || catalog.some((t) => t.effect !== "read"))
      throw Error("Expected three public reads.");
    const action = catalog.find((x) => x.name === "compare_absence");
    const plan = registry.prepare({
      kind: "action",
      action: action.ref,
      arguments: { driver: "Maya" },
    });
    const [receipt] = await registry.execute(
      plan,
      (items) =>
        items.every(
          (i) => i.effect === "read" && i.origin === new URL(base).origin,
        ),
      crypto.randomUUID(),
    );
    if (receipt.status !== "succeeded" || !receipt.result.proposed)
      throw Error("No usable plan returned.");
    const r = receipt.result;
    $("out").textContent =
      r.kept +
      " → " +
      r.proposed.crates +
      " crates · " +
      catalog.length +
      " read-only tools";
    $("evidence").textContent = JSON.stringify(
      { available: catalog.map((t) => t.name), receipt },
      null,
      2,
    );
  } catch (e) {
    $("out").textContent = "Lookup stopped. " + e.message;
  } finally {
    $("connect").disabled = false;
  }
};

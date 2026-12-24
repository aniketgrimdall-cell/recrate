// A no-key exercise of real registered actions. Routing here is deterministic.
export function attachDrill({ engine, desk, modal, esc }) {
  const $ = (id) => document.getElementById(id);
  async function call(name, args = {}, write = false) {
    const { base, network } = engine.top;
    const action = engine.actions
      .catalog({ base, network: network.name })
      .find((x) => x.name === name);
    if (!action) throw Error("Action unavailable. Reload the board.");
    const plan = engine.actions.prepare({
      kind: "action",
      action: action.ref,
      arguments: args,
    });
    const [receipt] = await engine.actions.execute(
      plan,
      (items) =>
        items.every(
          (i) =>
            i.origin === location.origin &&
            (i.effect === "read" ||
              (write &&
                i.action === "set_availability" &&
                i.effect === "write")),
        ),
      crypto.randomUUID(),
    );
    if (receipt.status !== "succeeded" || receipt.result.ok === false)
      throw Error(
        receipt.result?.reason ||
          "Action did not complete. Inspect the board before retrying.",
      );
    return receipt.result;
  }
  async function drill(index) {
    const snapshot = desk.read();
    const candidates = snapshot.plan.trips.map((t) => t.driver);
    if (!candidates.length)
      return modal(
        "No trips to test",
        "<p>Restore a volunteer or edit an event window first.</p>",
      );
    const i = index ?? candidates[0];
    const { board: b, plan } = snapshot,
      driver = b.drivers[i].name;
    const trip = plan.trips.find((t) => t.driver === i),
      supply = b.lots[trip.lot].name;
    const board = await call("read_board");
    const audit = await call("inspect_options", { supply });
    const result = await call("compare_absence", { driver });
    if (snapshot.revision !== desk.read().revision)
      throw Error("Board changed. Run the drill again.");
    const kept = plan.crates - trip.count,
      after = result.proposed,
      rows = after.trips
        .map((t) => {
          const old = board.trips.find((x) => x.supply === t.supply);
          return (
            '<div class="audit"><b>' +
            esc(t.supply) +
            "</b> · " +
            esc(t.recipient) +
            "<br>" +
            (old && old.driver !== t.driver
              ? "<s>" + esc(old.driver) + "</s> → "
              : "") +
            esc(t.driver) +
            " · " +
            t.pickup +
            "–" +
            t.finish +
            "</div>"
          );
        })
        .join("");
    const raw = esc(
      JSON.stringify(
        { read_board: board, inspect_options: audit, compare_absence: result },
        null,
        2,
      ),
    );
    modal(
      "If " + driver + " cancels…",
      '<p>Pick a scheduled volunteer. The drill runs three browser tools directly, without a model or a change to the board.</p><div class="buttons">' +
        candidates
          .map(
            (k) =>
              '<button data-sim="' +
              k +
              '" class="' +
              (k === i ? "solid" : "") +
              '">' +
              esc(b.drivers[k].name) +
              "</button>",
          )
          .join("") +
        "</div><h3>" +
        kept +
        " → " +
        after.crates +
        " crates covered</h3><p>Keeping the remaining trips leaves " +
        (plan.total - kept) +
        " crates behind. Replanning recovers " +
        (after.crates - kept) +
        ".</p>" +
        rows +
        after.unmatched
          .map(
            (t) =>
              "<p>Unassigned · " +
              esc(t.supply) +
              " · " +
              esc(t.reason) +
              "</p>",
          )
          .join("") +
        "<details><summary>View 3 tool results · JSON</summary><pre>" +
        raw +
        '</pre></details><p>This tab only. Applying clears any previous approval.</p><button class="solid" id="apply">Mark ' +
        esc(driver) +
        " unavailable</button>",
    );
    for (const el of $("content").querySelectorAll("[data-sim]"))
      el.onclick = () => start(+el.dataset.sim);
    $("apply").onclick = async () => {
      try {
        $("apply").disabled = true;
        await call(
          "set_availability",
          { driver, available: false, revision: snapshot.revision },
          true,
        );
        $("modal").close();
      } catch (e) {
        $("error").textContent = e.message;
      }
    };
  }
  function start(i) {
    drill(i).catch((e) =>
      modal("Drill unavailable", "<p>" + esc(e.message) + "</p>"),
    );
  }
  $("drill").disabled = false;
  $("drill").onclick = () => start();
}

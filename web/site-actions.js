import { registerReads, action, label } from "./tools.js";
import { desk } from "./session.js";
export function registerActions(registry) {
  registerReads(registry, desk);
  registry.register(
    action(
      "set_availability",
      "Stage a reversible change to one volunteer on this page. Use the exact driver and revision from read_board. Clears any previous approval. Does not contact anyone.",
      {
        driver: label,
        available: { type: "boolean" },
        revision: { type: "integer", minimum: 1 },
      },
      ({ driver, available, revision }) => {
        const state = desk.read(),
          i = state.board.drivers.findIndex((d) => d.name === driver);
        if (i < 0 || state.revision !== revision)
          return {
            ok: false,
            reason: "Unknown driver or outdated board. Read it again.",
          };
        if (state.absent.includes(i) === available) {
          desk.toggle(i);
          window.dispatchEvent(new Event("replanned"));
        }
        return {
          ok: true,
          revision: desk.read().revision,
          crates: desk.read().plan.crates,
        };
      },
      "write",
    ),
  );
}

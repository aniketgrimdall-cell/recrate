import { registerReads } from "../tools.js";
import { createDesk } from "../state.js";
const publicDesk = createDesk(
  await (
    await fetch(new URL("../example.json", import.meta.url), {
      credentials: "omit",
    })
  ).json(),
);
export function registerActions(registry) {
  registerReads(registry, publicDesk, true);
}

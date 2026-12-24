import { createDesk } from "./state.js";
export const example = await (
  await fetch(new URL("./example.json", import.meta.url))
).json();
export const desk = createDesk(example);

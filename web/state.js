import { compare } from "./planner.js";
export function createDesk(board) {
  let current,
    absent = [],
    revision = 0,
    approved = null,
    result;
  function replace(next, off) {
    result = compare(next, off);
    current = structuredClone(next);
    absent = off.slice();
    revision++;
    approved = null;
  }
  replace(board, []);
  const read = () =>
    structuredClone({ board: current, absent, revision, approved, ...result });
  return {
    read,
    update: (b) => replace(b, []),
    toggle: (i) =>
      replace(
        current,
        absent.includes(i) ? absent.filter((x) => x !== i) : [...absent, i],
      ),
    approve(id) {
      if (id !== revision)
        throw Error("The plan changed. Review the latest version.");
      const { plan } = read();
      if (!plan.trips.length) throw Error("No trips to approve.");
      approved = {
        schema: "recrate/1",
        revision,
        board: structuredClone(current),
        absent: absent.slice(),
        plan,
      };
      return structuredClone(approved);
    },
  };
}

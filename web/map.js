// Schematic, no location services. Each endpoint follows its handoff row.
export const colors = [
  "#0d7058",
  "#c25227",
  "#514baf",
  "#935585",
  "#235c86",
  "#735425",
];
export function drawMap(board, plan) {
  const ends = [
    [459, 57],
    [541, 162],
    [390, 258],
    [194, 56],
    [162, 255],
    [303, 195],
  ];
  const roads = [
    "M-10 120H322V57H459",
    "M-10 163H595",
    "M95 -10V220H390V315",
    "M26 264H266V163",
    "M459 -10V203L572 310",
    "M0 50H233V305",
    "M0 217L208 0",
    "M0 305L310 0",
    "M350 -10V310",
    "M50 0V300",
    "M0 87H612",
    "M0 197H612",
    "M0 246H612",
    "M0 22H612",
    "M415 0V310",
    "M500 0V310",
    "M542 0V310",
    "M292 0V310",
  ];
  const routes = [
    "M128 163H208V121H322V57H459",
    "M128 163H541",
    "M128 163V220H390V258",
    "M128 163H194V56",
    "M128 163V255H162",
    "M128 163H303V195",
  ];
  let svg =
    '<svg viewBox="0 0 610 300" role="img" aria-label="Schematic of pickup routes numbered to match handoffs"><defs><pattern id="blocks" width="67" height="39" patternUnits="userSpaceOnUse"><rect width="67" height="39" fill="#ecebe1"/><path d="M4 6h22v25H4zM32 6h30v12H32zM33 22h14v10H33z" fill="#e3e2d6"/></pattern></defs><rect width="610" height="300" fill="url(#blocks)"/><path fill="#ccdfbc" d="M0 0H139L46 100H0ZM405 197H513V304H419ZM165 184h73v77h-73zM366 0h78v85h-78z"/>';
  svg += roads
    .map(
      (d) =>
        '<path d="' + d + '" fill="none" stroke="#fffef7" stroke-width="8"/>',
    )
    .join("");
  svg +=
    '<path d="M237 -9C217 106 396 70 396 159S298 240 332 325" fill="none" stroke="#a4d5d9" stroke-width="33"/>';
  for (let [x, y] of [
    [31, 68],
    [19, 41],
    [65, 20],
    [381, 21],
    [408, 42],
    [199, 210],
    [438, 245],
    [465, 262],
    [484, 215],
    [598, 201],
    [548, 260],
  ])
    svg +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="7" fill="#9fc298"/><circle cx="' +
      (x - 2) +
      '" cy="' +
      (y - 2) +
      '" r="5" fill="#b5d4a9"/>';
  for (const t of plan.trips.slice().reverse()) {
    const d = routes[t.lot];
    svg +=
      '<path d="' +
      d +
      '" fill="none" stroke="#fff" stroke-linejoin="round" stroke-width="10"/><path d="' +
      d +
      '" fill="none" stroke="' +
      colors[t.lot] +
      '" stroke-linejoin="round" stroke-width="5" stroke-dasharray="10 3"/>';
  }
  svg +=
    '<g font-family="system-ui" font-size="13" font-weight="700" text-anchor="middle"><rect x="101" y="136" width="54" height="54" rx="15" fill="#123c32" stroke="white" stroke-width="4"/><path d="M111 157l17-10 17 10v2h-34zm3 5h28v15h-5v-11h-18v11h-5z" fill="#dafa79"/><text x="128" y="123" stroke="white" stroke-width="5" paint-order="stroke">PICKUP</text>';
  for (const t of plan.trips) {
    const [x, y] = ends[t.lot],
      name = board.groups[t.group].name;
    svg +=
      '<circle cx="' +
      x +
      '" cy="' +
      y +
      '" r="17" fill="' +
      colors[t.lot] +
      '" stroke="white" stroke-width="3"/><text fill="white" x="' +
      x +
      '" y="' +
      (y + 5) +
      '">' +
      (t.lot + 1) +
      '</text><text x="' +
      Math.min(x, 531) +
      '" y="' +
      (y + 35) +
      '" fill="#183734" stroke="#fff" stroke-width="5" paint-order="stroke">' +
      (name.length > 16 ? name.slice(0, 14) + "…" : name).replaceAll(
        "&",
        "&amp;",
      ) +
      "</text>";
  }
  return svg + "</g></svg>";
}

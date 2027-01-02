// Single-line lettering for the pen preview. The site's fonts take over as each word is finished.
const LETTERS = {
  A:"M0 10L3 0L6 10 M1 7H5", B:"M0 10V0H3Q6 0 6 3Q6 5 3 5H0 M3 5Q6 5 6 7.5T3 10H0",
  C:"M6 1Q5 0 3 0Q0 0 0 5T3 10Q5 10 6 9", D:"M0 10V0H2Q6 0 6 5T2 10Z",
  E:"M6 0H0V10H6 M0 5H5", F:"M0 10V0H6 M0 5H5",
  G:"M6 1Q5 0 3 0Q0 0 0 5T3 10Q5 10 6 9V6H3", H:"M0 0V10 M6 0V10 M0 5H6",
  I:"M0 0H6 M3 0V10 M0 10H6", J:"M6 0V7Q6 10 3 10T0 7", K:"M0 0V10 M6 0L0 5L6 10",
  L:"M0 0V10H6", M:"M0 10V0L3 5L6 0V10", N:"M0 10V0L6 10V0",
  O:"M3 0Q0 0 0 5T3 10Q6 10 6 5T3 0", P:"M0 10V0H3Q6 0 6 2.6T3 5H0",
  Q:"M3 0Q0 0 0 5T3 10Q6 10 6 5T3 0 M4 8L6 11", R:"M0 10V0H3Q6 0 6 2.6T3 5H0 M3 5L6 10",
  S:"M6 1Q5 0 3 0Q0 0 0 2.5Q0 4 3 5Q6 6 6 8Q6 10 3 10Q1 10 0 9",
  T:"M0 0H6 M3 0V10", U:"M0 0V7Q0 10 3 10T6 7V0", V:"M0 0L3 10L6 0",
  W:"M0 0L1.5 10L3 5L4.5 10L6 0", X:"M0 0L6 10 M6 0L0 10",
  Y:"M0 0L3 5L6 0 M3 5V10", Z:"M0 0H6L0 10H6",
  a:"M6 7Q6 3 3 3Q0 3 0 6.5T3 10Q6 10 6 7 M6 3V10", b:"M0 0V10 M0 7Q0 3 3 3Q6 3 6 6.5T3 10Q0 10 0 7",
  c:"M6 4Q5 3 3 3Q0 3 0 6.5T3 10Q5 10 6 9", d:"M6 0V10 M6 7Q6 3 3 3Q0 3 0 6.5T3 10Q6 10 6 7",
  e:"M0 6H6Q6 3 3 3Q0 3 0 6.5T3 10Q5 10 6 9", f:"M2 10V3Q2 0 5 0H6 M0 4H5",
  g:"M6 3V11Q6 13 3 13Q1 13 0 12 M6 6.5Q6 3 3 3Q0 3 0 6.5T3 10Q6 10 6 6.5",
  h:"M0 0V10 M0 6Q0 3 3 3T6 6V10", i:"M3 3V10 M3 0h.2",
  j:"M4 3V11Q4 13 1 13 M4 0h.2", k:"M0 0V10 M6 3L0 7L6 10", l:"M2 0V9Q2 10 4 10",
  m:"M0 10V3 M0 5Q0 3 1.5 3T3 5V10 M3 5Q3 3 4.5 3T6 5V10", n:"M0 3V10 M0 6Q0 3 3 3T6 6V10",
  o:"M3 3Q0 3 0 6.5T3 10Q6 10 6 6.5T3 3", p:"M0 13V3 M0 7Q0 3 3 3Q6 3 6 6.5T3 10Q0 10 0 7",
  q:"M6 13V3 M6 7Q6 3 3 3Q0 3 0 6.5T3 10Q6 10 6 7", r:"M0 10V3 M0 6Q1 3 5 3H6",
  s:"M6 4Q5 3 3 3Q0 3 0 5Q0 6 3 6.5Q6 7 6 8.5T3 10Q1 10 0 9",
  t:"M2 1V8Q2 10 4 10H6 M0 4H5", u:"M0 3V7Q0 10 3 10T6 7 M6 3V10",
  v:"M0 3L3 10L6 3", w:"M0 3L1.5 10L3 6L4.5 10L6 3", x:"M0 3L6 10 M6 3L0 10",
  y:"M0 3L3 10 M6 3L2 13", z:"M0 3H6L0 10H6", ".":"M3 9.9h.2", ",":"M3 9.5L2.5 11",
};

const SVG = "http://www.w3.org/2000/svg";
const positionText = ({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`;

export function paintStroke(stroke, fraction) {
  const distance = stroke.length * fraction;
  const tip = stroke.pointAt(distance);
  const trail = stroke.points.slice(0, Math.floor(distance / stroke.spacing) + 1);
  stroke.ink.setAttribute("d", `M${trail.join(" L")} L${positionText(tip)}`);
  return tip;
}

/** Map the pen's paths to the live form after fonts and line wrapping have settled. */
export function planContactDrawing(card, form, board, guides, strokes, home) {
  const bounds = card.getBoundingClientRect();
  board.setAttribute("viewBox", `0 0 ${bounds.width} ${bounds.height}`);
  const groups = [];
  const range = document.createRange();

  function stroke(group, d, x = 0, y = 0, scaleX = 1, scaleY = 1) {
    const guide = document.createElementNS(SVG, "path");
    guide.setAttribute("d", d);
    guides.append(guide);
    const ink = document.createElementNS(SVG, "path");
    ink.setAttribute("stroke-width", group.width);
    strokes.append(ink);

    const length = guide.getTotalLength();
    const spacing = 1.4 / Math.max(scaleX, scaleY);
    function pointAt(distance) {
      const point = guide.getPointAtLength(distance);
      return { x: x + point.x * scaleX, y: y + point.y * scaleY };
    }

    const points = [];
    for (let distance = 0; distance < length; distance += spacing) {
      points.push(positionText(pointAt(distance)));
    }
    group.paths.push({
      ink, pointAt, points, spacing, length,
      first: pointAt(0),
      last: pointAt(length),
      weight: length * Math.sqrt(scaleX * scaleY),
    });
  }

  function lettering(group, element) {
    const node = element.firstChild;
    if (!node || node.nodeType !== Node.TEXT_NODE) return;
    const height = Number.parseFloat(getComputedStyle(element).fontSize) * 0.75;
    for (const [index, character] of node.textContent.split("").entries()) {
      if (!LETTERS[character]) continue;
      range.setStart(node, index);
      range.setEnd(node, index + 1);
      const rect = range.getBoundingClientRect();
      const x = rect.left - bounds.left + rect.width * 0.07;
      const y = rect.top - bounds.top + (rect.height - height) * 0.45;
      for (const line of LETTERS[character].split(/ (?=M)/)) {
        stroke(group, line, x, y, rect.width * 0.86 / 6, height / 10);
      }
    }
  }

  function perimeter(group, element) {
    const { left, top, width, height } = element.getBoundingClientRect();
    const x = left - bounds.left;
    const y = top - bounds.top;
    const r = Math.min(Number.parseFloat(getComputedStyle(element).borderTopLeftRadius), width / 2, height / 2);
    const right = x + width;
    const bottom = y + height;
    stroke(group, `M${x + r} ${y} H${right - r} Q${right} ${y} ${right} ${y + r} V${bottom - r}
      Q${right} ${bottom} ${right - r} ${bottom} H${x + r} Q${x} ${bottom} ${x} ${bottom - r}
      V${y + r} Q${x} ${y} ${x + r} ${y}`);
  }

  function add(element, width, draw) {
    const group = { element, width, paths: [] };
    draw(group);
    if (group.paths.length) groups.push(group);
  }

  const copy = card.querySelector(".contact-copy");
  for (const word of copy.querySelectorAll("[data-plot-word]")) {
    add(word, word.closest("h2") ? 3.4 : 1.4, (group) => lettering(group, word));
  }
  for (const link of copy.querySelectorAll(".contact-links a")) {
    add(link, 1.5, (group) => {
      lettering(group, link);
      range.selectNodeContents(link);
      const rect = range.getBoundingClientRect();
      stroke(group, `M${rect.left - bounds.left} ${rect.bottom - bounds.top + 3} h${rect.width}`);
    });
  }
  for (const field of form.querySelectorAll(".field")) {
    const label = field.querySelector("label");
    const input = field.querySelector("input, textarea");
    add(label, 1.5, (group) => lettering(group, label));
    add(input, 1.9, (group) => perimeter(group, input));
  }
  const submit = form.querySelector("button[type=submit]");
  add(submit, 2, (group) => {
    perimeter(group, submit);
    for (const word of submit.querySelectorAll("[data-plot-word]")) lettering(group, word);
  });

  const moves = [];
  let time = 0;
  let previous = home;
  function move(weight, event) {
    time += weight;
    moves.push({ ...event, end: time });
  }
  for (const group of groups) {
    for (const path of group.paths) {
      const distance = Math.hypot(path.first.x - previous.x, path.first.y - previous.y);
      move(6 + Math.sqrt(distance) * 2.6, { from: previous, to: path.first });
      move(Math.max(8, path.weight), { path });
      previous = path.last;
    }
    move(8, { reveal: group, at: previous });
  }
  move(185, { from: previous, to: home });

  return { groups, moves, time };
}

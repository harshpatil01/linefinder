import { sample, build, search } from "./search.mjs";

// Hero "search preview": types example queries into a mock search box and
// lists real matches from the same index as the tool below. Text is set with
// textContent; highlights are built from match offsets.
const QUERIES = ["delayed", "dock 3", "handover", "inspection"];
const TYPE_MS = 110;
const HOLD_MS = 2600;
const db = build(sample);
const query = document.getElementById("demo-query");
const hits = document.getElementById("demo-hits");
const meta = document.getElementById("demo-meta");
const pause = document.getElementById("demo-pause");
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let q = 0,
  typed = 0,
  timer = 0,
  paused = false;

function line(hit) {
  const li = document.createElement("li");
  const where = document.createElement("small");
  where.textContent = db.names[hit.file] + " · L" + hit.number;
  li.append(where);
  let at = 0;
  for (const m of hit.marks) {
    li.append(hit.value.slice(at, m.start));
    const mark = document.createElement("mark");
    mark.textContent = hit.value.slice(m.start, m.end);
    li.append(mark);
    at = m.end;
  }
  li.append(hit.value.slice(at));
  return li;
}
function show(text, final) {
  query.textContent = text;
  if (!final) return;
  const found = search(db, text, "all");
  hits.replaceChildren(...found.slice(0, 3).map(line));
  if (!found.length) {
    const li = document.createElement("li");
    li.className = "none";
    li.textContent = "No matching lines";
    hits.append(li);
  }
  meta.textContent =
    found.length +
    (found.length === 1 ? " line" : " lines") +
    " · " +
    db.names.length +
    " docs";
}
function step() {
  const word = QUERIES[q];
  if (typed < word.length) {
    typed++;
    show(word.slice(0, typed), typed === word.length);
    timer = setTimeout(step, typed === word.length ? HOLD_MS : TYPE_MS);
  } else {
    q = (q + 1) % QUERIES.length;
    typed = 0;
    hits.replaceChildren();
    show("", false);
    timer = setTimeout(step, 400);
  }
}
function sync() {
  clearTimeout(timer);
  pause.hidden = reduced.matches;
  pause.textContent = paused ? "Play" : "Pause";
  if (reduced.matches) {
    typed = QUERIES[q].length;
    show(QUERIES[q], true);
    return;
  }
  if (!paused && !document.hidden) timer = setTimeout(step, 300);
}
pause.addEventListener("click", () => {
  paused = !paused;
  sync();
});
reduced.addEventListener("change", sync);
document.addEventListener("visibilitychange", sync);
typed = QUERIES[0].length;
show(QUERIES[0], true);
q = 0;
sync();

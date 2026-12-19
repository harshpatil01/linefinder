import { sample, build, search, excerpt } from "./search.mjs";
const el = (id) => document.getElementById(id);
function node(tag, text) {
  const n = document.createElement(tag);
  n.textContent = text;
  return n;
}
let files = sample,
  db = build(files),
  selected = -1,
  limit = 20,
  shown = [],
  version = 0;
function render() {
  const hits = search(db, el("query").value, el("mode").value);
  shown = selected === -1 ? hits : hits.filter((h) => h.file === selected);
  el("status").textContent =
    (files === sample ? "Fictional sample" : "Local index") +
    " · " +
    files.length +
    (files.length === 1 ? " document · " : " documents · ") +
    db.index.size.toLocaleString() +
    (db.index.size === 1 ? " unique word" : " unique words");
  el("docs").replaceChildren();
  const counts = files.map(() => 0);
  hits.forEach((h) => counts[h.file]++);
  ["All documents", ...db.names].forEach((name, i) => {
    const b = node("button", name);
    b.append(node("strong", i === 0 ? hits.length : counts[i - 1]));
    b.setAttribute("aria-pressed", i - 1 === selected);
    b.onclick = () => {
      selected = i - 1;
      limit = 20;
      render();
      el("docs").children[i].focus({ preventScroll: true });
    };
    el("docs").append(b);
  });
  el("hits").replaceChildren();
  el("count").textContent =
    shown.length + " matching line" + (shown.length === 1 ? "" : "s");
  el("export").disabled = !shown.length;
  if (!shown.length)
    el("hits").append(
      node(
        "p",
        !el("query").value.trim()
          ? "Enter a search term."
          : "No matches. Try another word, mode or document.",
      ),
    );
  for (const hit of shown.slice(0, limit)) {
    const card = node("article", ""),
      head = node("div", "");
    head.className = "line";
    head.append(node("strong", db.names[hit.file] + " · L" + hit.number));
    const context = node("button", "Show context");
    context.className = "link";
    head.append(context);
    const before = node("p", ""),
      after = node("p", ""),
      body = node("blockquote", "");
    before.hidden = after.hidden = true;
    const adjacent = (offset) =>
      db.lines[hit.id + offset]?.file === hit.file
        ? db.lines[hit.id + offset].value
        : "";
    before.textContent = adjacent(-1);
    after.textContent = adjacent(1);
    context.hidden = !before.textContent && !after.textContent;
    context.setAttribute("aria-expanded", "false");
    context.onclick = () => {
      before.hidden = after.hidden = !before.hidden;
      context.textContent = before.hidden ? "Show context" : "Hide context";
      context.setAttribute("aria-expanded", String(!before.hidden));
    };
    let last = 0;
    for (const m of hit.marks) {
      body.append(
        hit.value.slice(last, m.start),
        node("mark", hit.value.slice(m.start, m.end)),
      );
      last = m.end;
    }
    body.append(hit.value.slice(last));
    card.append(head, before, body, after);
    el("hits").append(card);
  }
  el("more").hidden = limit >= shown.length;
}
function add(incoming) {
  const next = files === sample ? incoming : files.concat(incoming);
  if (next.reduce((n, f) => n + new Blob([f.text]).size, 0) > 1000000)
    throw Error("Keep the combined text under 1 MB.");
  if (new Set(next.map((f) => f.name)).size !== next.length)
    throw Error("Duplicate name. Rename the document before adding it.");
  const built = build(next);
  if (!built.words) throw Error("Add some searchable words.");
  if (files === sample) el("query").value = "";
  db = built;
  files = next;
  selected = -1;
  limit = 20;
  el("error").textContent = "";
  render();
  el("query").focus();
}
el("query").oninput = el("mode").onchange = () => {
  limit = 20;
  render();
};
el("more").onclick = () => {
  limit += 20;
  render();
};
el("reset").onclick = () => {
  version++;
  files = sample;
  db = build(files);
  selected = -1;
  limit = 20;
  el("query").value = "shipment";
  el("mode").value = "all";
  el("error").textContent = "";
  render();
};
el("add").onclick = () => el("files").click();
el("files").onchange = async () => {
  const batch = [...el("files").files],
    current = version;
  el("files").value = "";
  if (!batch.length) return;
  try {
    if (
      batch.length > 30 ||
      batch.reduce((n, f) => n + f.size, 0) > 1000000 ||
      batch.some((f) => !/[.](txt|md|log|csv)$/i.test(f.name))
    )
      throw Error(
        "Use up to 30 TXT, MD, CSV or LOG files under 1 MB combined.",
      );
    const data = await Promise.all(
      batch.map(async (f) => ({ name: f.name, text: await f.text() })),
    );
    if (version === current) add(data);
  } catch (e) {
    if (version === current) el("error").textContent = e.message;
  }
};
el("paste").onclick = () => el("dialog").showModal();
el("cancel").onclick = () => el("dialog").close();
el("dialog").onclose = () => {
  for (const id of ["name", "text"]) el(id).value = "";
  el("warning").textContent = "";
};
el("apply").onclick = () => {
  try {
    if (!el("text").value.trim()) throw Error("Paste text first.");
    add([
      {
        name:
          el("name").value.trim() ||
          "Note " + (files === sample ? 1 : files.length + 1),
        text: el("text").value,
      },
    ]);
    el("dialog").close();
    el("query").focus();
  } catch (e) {
    el("warning").textContent = e.message;
  }
};
el("export").onclick = () => {
  const link = node("a", "");
  link.href = URL.createObjectURL(
    new Blob([shown.map((h) => excerpt(db, h)).join("\n\n")], {
      type: "text/plain;charset=utf-8",
    }),
  );
  link.download = "matching-lines.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
render();

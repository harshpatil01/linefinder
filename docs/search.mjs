export const sample = [
  {
    name: "Dispatch notes.txt",
    text: "08:30 · Morning handover\nNorthbound shipment delayed by two hours.\nSend revised arrival time to the receiving team.\nSouthbound route cleared at 09:15.\nDock 3 is available after lunch.",
  },
  {
    name: "Supplier update.md",
    text: "Weekly supplier review\nPaper stock confirmed for Friday.\nA delayed shipment of cartons will arrive Monday.\nUse the reserve stock until then.",
  },
  {
    name: "Warehouse log.txt",
    text: "Dock 3 inspection complete.\nPallet count confirmed for the next shipment.\nCold storage inspection delayed until Thursday.\nAsk receiving to update the handover notes.",
  },
];
export function tokens(text) {
  return Array.from(text.matchAll(/[\p{L}\p{N}][\p{L}\p{N}\p{M}]*/gu), (m) => ({
    key: m[0].normalize("NFC").toLowerCase(),
    start: m.index,
    end: m.index + m[0].length,
  }));
}
export function build(files) {
  if (
    files.length > 30 ||
    files.reduce((sum, f) => sum + f.text.length, 0) > 1000000
  )
    throw Error("Choose up to 30 files totalling at most 1 MB.");
  const index = new Map(),
    lines = [];
  let words = 0;
  files.forEach(({ text }, file) => {
    if (text.includes("\0")) throw Error("Use UTF-8 plain text files only.");
    const source = text.split(/\r\n?|\n/);
    if (lines.length + source.length > 30000)
      throw Error("Choose fewer than 30,001 lines.");
    source.forEach((value, i) => {
      if (value.length > 10000)
        throw Error(
          "Split long lines into sections of at most 10,000 characters.",
        );
      const parts = tokens(value);
      words += parts.length;
      if (words > 120000) throw Error("Choose at most 120,000 words.");
      const id = lines.length;
      lines.push({ file, number: i + 1, value, parts });
      for (const { key } of parts) {
        if (!index.has(key)) index.set(key, new Set());
        index.get(key).add(id);
      }
    });
  });
  return { index, lines, words, names: files.map((f) => f.name) };
}
export function search(db, query, mode) {
  const keys = tokens(query).map((x) => x.key);
  if (!keys.length) return [];
  const unique = new Set(keys);
  const lists = [...unique]
    .map((k) => db.index.get(k) || new Set())
    .sort((a, b) => a.size - b.size);
  const candidates =
    mode === "any"
      ? new Set(lists.flatMap((set) => Array.from(set)))
      : lists[0];
  const hits = [];
  for (const id of candidates) {
    if (mode !== "any" && !lists.every((set) => set.has(id))) continue;
    const line = db.lines[id];
    let marks;
    if (mode === "phrase") {
      marks = [];
      for (let i = 0; i <= line.parts.length - keys.length;) {
        if (keys.every((key, j) => line.parts[i + j].key === key)) {
          marks.push({
            start: line.parts[i].start,
            end: line.parts[i + keys.length - 1].end,
          });
          i += keys.length;
        } else i++;
      }
      if (!marks.length) continue;
    } else marks = line.parts.filter((t) => unique.has(t.key));
    hits.push({ ...line, id, marks });
  }
  return hits.sort((a, b) => a.id - b.id);
}
export function excerpt(db, hit) {
  return db.names[hit.file] + " · line " + hit.number + "\n" + hit.value;
}

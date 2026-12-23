# Linefinder

**Document Search & Information Retrieval**

Search local text files for a handover detail, compare matching lines across reports and save excerpts with source names and line numbers.

[Open Linefinder](https://harshpatil01.github.io/linefinder/)

## Browser demo

This personal, AI-assisted JavaScript extension uses the inverted-index concept from [the original C learning project](https://github.com/harshpatil01/Inverted-Search). It includes three fictional operations documents. It runs separately from the original program.

From the repository root, start the demo with Python 3 and visit [Linefinder](http://127.0.0.1:4226/).

```sh
python3 -m http.server 4226 --bind 127.0.0.1 --directory docs
```

Run the tests with Node.js 22 using `node --test tests/search.test.mjs`.

Try **shipment delayed**. All words finds two sample lines. Exact phrase finds one. Any word finds four. Open the context to read the adjacent lines. The first file selection or pasted note replaces the examples. Further imports add to the index. Reset or reload to clear the imported content.

- `docs/search.mjs` maps normalised words to sets of line IDs. All words intersects those sets, Any word combines them and Exact phrase checks token order on candidate lines.
- `docs/app.mjs` handles local text, filtering, highlighting and the plain-text export. Exported excerpts include matching text and file names. Review them before sharing.
- UTF-8 TXT, MD, CSV and LOG only. CSV is searched as text. No PDF parsing, OCR, cross-line phrases or fuzzy matching. Limits are 30 files, 1 MB, 120,000 words, 30,000 lines and 10,000 characters per line.

## Design trade-off

Indexing once makes repeated searches possible without rescanning all documents. Keeping word positions in memory enables highlights and context but limits the size of the collection.

## Licence

MIT, see [LICENSE](LICENSE).

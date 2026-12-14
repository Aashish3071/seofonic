// Run after next build. Repeated navigation, control labels, form hints and footers are intentionally excluded.
import fs from "node:fs";
import path from "node:path";
import { load } from "cheerio";
const root = ".next/server/app";
const fragments = new Map(),
  titles = new Set(),
  descriptions = new Set(),
  headings = new Set(),
  issues = [];
let count = 0;
for (const page of fs
  .readdirSync(root, { recursive: true })
  .filter((p) => p.endsWith(".html") && !p.startsWith("_"))) {
  const $ = load(fs.readFileSync(path.join(root, page), "utf8"));
  if (!$("main#main").length) continue;
  count++;
  for (const [label, value, seen] of [
    ["heading", $("main h1").text().trim().toLowerCase(), headings],
    ["title", $("title").text(), titles],
    ["description", $("meta[name=description]").attr("content"), descriptions],
  ]) {
    if (!value || seen.has(value))
      issues.push(page + " missing or repeated " + label);
    seen.add(value);
  }
  if ($("main h1").length !== 1)
    issues.push(page + " needs one primary heading");
  const blocks = new Set();
  $("main p,main dd,main blockquote,main li,main h1,main h2,main h3").each(
    (_, element) => {
      // Form hints (such as the audit form's note) repeat by design.
      if ($(element).closest("form").length) return;
      const words =
        $(element)
          .text()
          .toLowerCase()
          .match(/[\p{L}\p{N}]+/gu) ?? [];
      if (words.length < 6) return;
      if (blocks.has(words.join(" ")))
        issues.push(
          page + " repeats its own text " + words.slice(0, 12).join(" "),
        );
      blocks.add(words.join(" "));
      for (let i = 0; i <= Math.max(0, words.length - 12); i++) {
        const key = words.slice(i, i + 12).join(" ");
        if (fragments.get(key) === page) continue;
        if (fragments.has(key))
          issues.push(page + " repeats " + fragments.get(key) + " — " + key);
        else fragments.set(key, page);
      }
    },
  );
}
console.log(
  count + " public pages checked. " + issues.length + " content flags.",
);
if (!count || issues.length) {
  console.error(issues.slice(0, 5));
  process.exitCode = 1;
}

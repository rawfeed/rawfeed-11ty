// Facts about the site in the current folder: configuration, languages and file editing.
import fs from "node:fs";
import { loadConfig } from "../../src/lib/config/read.mjs";
import path from "node:path";
import YAML from "yaml";
import { CLI, fail, ok, read, warn, write } from "./ui.mjs";

export const CONFIG = "src/_data/site.yaml";
// The values the CLI changes. The rest of _config/ is edited by hand.
export const STATE = "src/_data/state.json";
// Interface texts: src/_data/screen/<name>.yaml, and src/_data/screen/<code>/ for the other languages.
export const SCREEN = "src/_data/screen";
// Pages of the theme sections. Each language has its own copy in src/pages/<code>/.
export const SECTION_PAGES = [
  "src/blog/index.md",
  "src/blog/tags/index.md",
  "src/pixels/index.md",
];

export function requireSite() {
  if (!fs.existsSync(CONFIG) || !fs.existsSync(STATE))
    fail(`${CONFIG} or ${STATE} not found: run this command in the folder of your site`);
}

// The configuration of the site in `root`, not of the folder these scripts are in.
export { loadConfig };
export const readState = () => JSON.parse(read(STATE));

// "pt_BR", "PT-br" and "pt-br" all become "pt-br". Returns null for invalid values.
export function normalizeCode(value) {
  const code = String(value ?? "")
    .trim()
    .toLowerCase()
    .replaceAll("_", "-");
  return /^[a-z]{2,3}(-[a-z0-9]{2,8})*$/.test(code) ? code : null;
}
const codeOf = (item) => normalizeCode(item?.code ?? item);

export function languages() {
  const primary =
    (fs.existsSync(CONFIG) && codeOf(loadConfig().language.default)) || "en-us";
  // Read the file again each time: lang:add and lang:rm change it.
  const available = fs.existsSync(STATE) ? readState().languages || [] : [];
  const others = [
    ...new Set(available.map(codeOf).filter((c) => c && c !== primary)),
  ];
  const names = Object.fromEntries(
    available.map((item) => [codeOf(item), item?.name]),
  );
  return { primary, others, codes: [primary, ...others], available, names };
}

// Folder of a language: null for the default one, whose files stay at the root.
export function resolveLang(requested) {
  if (requested === undefined) return null;
  const { primary, others, codes } = languages();
  const code = normalizeCode(requested);
  if (code === primary) return null;
  if (others.includes(code)) return code;
  fail(`Unknown language "${requested}". Available: ${codes.join(", ")}`, {
    hint: `Add a language with: ${CLI} lang:add <code>`,
  });
}
export const langDir = (base, lang) => (lang ? path.join(base, lang) : base);

const FRONT_MATTER = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/;
// Sets values in a YAML file or in the front matter of a Markdown file, keeping
// comments. With optional, a file without front matter is only a warning.
export function editYaml(file, changes, { front = false, optional } = {}) {
  const source = read(file);
  const header = front && FRONT_MATTER.exec(source);
  if (front && !header) {
    if (!optional) fail(file + " has no front matter");
    return warn("[!] " + file + " has no front matter");
  }
  const doc = YAML.parseDocument(front ? header[1] : source);
  for (const [key, value] of changes) doc.setIn(key, value);
  write(
    file,
    front
      ? "---\n" + doc.toString() + "---\n" + source.slice(header[0].length)
      : doc.toString(),
  );
}

let backedUp = false;
// Applies `change` to src/_data/state.json. The first change of a run keeps a .bak copy.
export function editState(change) {
  const state = readState();
  change(state);
  if (!backedUp) {
    fs.copyFileSync(STATE, STATE + ".bak");
    backedUp = true;
  }
  write(STATE, JSON.stringify(state, null, 2) + "\n");
}

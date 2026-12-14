// lang:add and lang:rm.
import fs from "node:fs";
import path from "node:path";
import { CLI, confirm, fail, ok, paint, warn } from "./ui.mjs";
import {
  SCREEN,
  SECTION_PAGES,
  STATE,
  editState,
  languages,
  normalizeCode,
} from "./project.mjs";

const FOLDERS = ["src/posts", "src/pages", "src/photos", "src/drafts"];
const setLanguages = (list) => editState((state) => (state.languages = list));

function secondary(value, command, rootMessage) {
  const code = normalizeCode(value);
  if (!code)
    fail(
      `Usage: ${CLI} ${command} <code>   (for example: pt-br, en-us, es-es)`,
    );
  if (code === languages().primary) fail(code + rootMessage);
  return code;
}

function copy(source, destination) {
  if (fs.existsSync(destination))
    return warn(`[!] ${destination} already exists, kept`);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(source, destination);
  ok(`:: Copied ${source} -> ${destination}`);
}
const filesIn = (dir, pattern) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((f) => f.isFile() && pattern.test(f.name))
        .map((f) => f.name)
        .sort()
    : [];

export function addLanguage(value) {
  const code = secondary(
    value,
    "lang:add",
    " is the default language (language.default in src/_data/language.yaml): its files stay at the root.",
  );
  for (const dir of FOLDERS) {
    const folder = path.join(dir, code);
    if (!fs.existsSync(folder)) {
      fs.mkdirSync(folder, { recursive: true });
      ok(`:: Folder '${folder}', created!`);
    }
  }
  for (const name of filesIn(SCREEN, /\.yaml$/))
    copy(path.join(SCREEN, name), path.join(SCREEN, code, name));
  for (const name of filesIn("src/pages", /\.(md|markdown|html)$/))
    copy(path.join("src/pages", name), path.join("src/pages", code, name));
  // The home, blog, tags and pixels pages, so they can be translated.
  for (const page of ["src/index.md", ...SECTION_PAGES])
    if (fs.existsSync(page)) copy(page, path.join("src/pages", code, page.slice(4)));
  const { codes, available, primary } = languages();
  if (codes.includes(code) && available.length)
    ok(`[*] ${code} is already in the languages of ${STATE}`);
  else {
    const list = available.length ? available : [primary];
    setLanguages([...list, code]);
    ok(`[*] ${code} added to the languages of ${STATE}`);
  }
  warn(
    `[!] Translate the copied files in src/pages/${code}/ and ${SCREEN}/${code}/.`,
  );
}

export async function removeLanguage(value, { yes }) {
  const code = secondary(
    value,
    "lang:rm",
    " is the default language (language.default in src/_data/language.yaml): its files are at the root and are not removed.",
  );
  const { others, available } = languages();
  const folders = [...FOLDERS, SCREEN]
    .map((dir) => path.join(dir, code))
    .filter((dir) => fs.existsSync(dir));
  const listed = others.includes(code);
  if (!folders.length && !listed)
    return ok(`[*] There is nothing of ${code} to remove.`);
  console.log("\n" + paint("bold", `This removes the language ${code}:`));
  for (const dir of folders) {
    const count = fs
      .readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile()).length;
    console.log(`  - ${dir}/ (${count} file(s))`);
  }
  if (listed)
    console.log(`  - ${code} from the languages of ${STATE}`);
  if (!(await confirm("\nDelete these files? This cannot be undone.", yes)))
    return warn("[!] Canceled.");
  for (const dir of folders) {
    fs.rmSync(dir, { recursive: true, force: true });
    ok(`:: Removed ${dir}/`);
  }
  if (listed) {
    const kept = available.filter(
      (item) => normalizeCode(item?.code ?? item) !== code,
    );
    setLanguages(kept);
    ok(`[*] ${code} removed from the languages of ${STATE}`);
  }
}

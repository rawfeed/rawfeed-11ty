// Translates the files of the default language (at the root) into the others, one
// file per call to an AI CLI. rawfeed-11ty finds what is missing, builds the request and
// writes the result; the AI only translates text.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import YAML from "yaml";
import * as agents from "../agents/runner.mjs";
import {
  CLI,
  Fail,
  confirm,
  fail,
  ok,
  paint,
  read,
  warn,
  write,
} from "../lib/ui.mjs";
import { SCREEN, SECTION_PAGES, languages, normalizeCode } from "../lib/project.mjs";
import { parseData } from "../lib/parse-data.mjs";

const SKILL = new URL("../templates/SKILL.md", import.meta.url);
const KINDS = ["posts", "pages", "pixels", "data"];
const FRONT_MATTER = /^---[ \t]*\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)([\s\S]*)$/;
const DATED = /^(\d{4}-\d{2}-\d{2})-(.+)$/;
const STAMP_KEY = "rawfeed_source";
const STAMP_LINE = /^# rawfeed_source: \S+\r?\n/;
const OPEN_MARK = "<<<RAWFEED_TRANSLATION";
const CLOSE_MARK = "RAWFEED_TRANSLATION>>>";
// Pages whose address is part of the theme and is never translated.
const FIXED_PERMALINKS = ["/", "/blog/", "/blog/tags/", "/pixels/"];
const FIXED_KEYS = [
  "provider", "mapping", "type", "action", "theme", "theme_light", "theme_dark",
  "lang", "shortname", "repo", "repo_id", "repo_category", "category_id", "user",
  "hostname", "name", "address", "logo", "qrcode",
];
// Values never translated: URLs, paths, colors, e-mails and file names. A leading
// slash alone is not enough: "/home" is a menu label, "/assets/a.png" is a path.
const TECHNICAL =
  /^(?:[a-z][\w+.-]*:\/\/|\/\S*[/.]|#|mailto:|tel:)|^[\w.+-]+@[\w-]+\.[\w.]+$|^\S+\.(?:png|jpe?g|gif|svg|webp|ico|pdf|js|css|json|xml)$/i;
const NATIVE_NAMES = {
  "pt-br": "Português (Brasil)", "pt-pt": "Português (Portugal)", pt: "Português",
  "en-us": "English (US)", "en-gb": "English (UK)", en: "English",
  "es-es": "Español (España)", "es-mx": "Español (México)", es: "Español",
  "fr-fr": "Français", fr: "Français", "de-de": "Deutsch", de: "Deutsch",
  "it-it": "Italiano", it: "Italiano", "ru-ru": "Русский", ru: "Русский",
  "ja-jp": "日本語", ja: "日本語", "zh-cn": "简体中文", "zh-tw": "繁體中文", zh: "中文",
};
const LABELS = {
  missing: "missing",
  copy: "untranslated copy",
  outdated: "outdated",
  current: "up to date",
  manual: "translated by hand, kept",
  ignored: "ignored (--ignore)",
};

// The answer of the agent cannot be used for this file.
class Invalid extends Error {}

const split = (text) => FRONT_MATTER.exec(text)?.slice(1, 3) || null;
const isObject = (v) => v !== null && typeof v === "object" && !Array.isArray(v);

function frontMatter(text, strict) {
  const parts = split(text);
  if (!parts) return {};
  try {
    const data = YAML.parse(parts[0]);
    return isObject(data) ? data : {};
  } catch (e) {
    if (strict)
      throw new Invalid(`invalid front matter (${e.message.split("\n")[0]})`);
    return {};
  }
}

// Replaces (or adds) a one-line top-level key, keeping everything else.
function setKey(front, key, value) {
  const line = `${key}: ${JSON.stringify(String(value))}`;
  const lines = front.split("\n");
  const index = lines.findIndex((l) => l === key + ":" || l.startsWith(key + ": "));
  if (index < 0) lines.push(line);
  else {
    lines[index] = line;
    while (/^\s+\S/.test(lines[index + 1] || "")) lines.splice(index + 1, 1);
  }
  return lines.join("\n");
}

// Changes in the source make the translation outdated. The ref line is ignored.
const sourceHash = (kind, text) =>
  crypto
    .createHash("sha256")
    .update(kind === "data" ? text : text.replace(/^ref:.*\r?\n/m, ""))
    .digest("hex")
    .slice(0, 12);

const slugify = (value) =>
  String(value)
    .normalize("NFKD")
    .replace(/\p{Mn}/gu, "")
    .toLowerCase()
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-z0-9_-]/g, "")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

// Text a visitor reads, as opposed to a URL, a path, a color or a number.
const isProse = (v) =>
  typeof v === "string" && /\p{L}/u.test(v) && !TECHNICAL.test(v.trim());
const proseIn = (v) =>
  v && typeof v === "object" ? Object.values(v).some(proseIn) : isProse(v);

function sameShape(a, b) {
  if (Array.isArray(a))
    return Array.isArray(b) && a.length === b.length && a.every((v, i) => sameShape(v, b[i]));
  if (isObject(a))
    return (
      isObject(b) &&
      Object.keys(a).join("\0") === Object.keys(b).join("\0") &&
      Object.keys(a).every((k) => sameShape(a[k], b[k]))
    );
  return !(b && typeof b === "object");
}

// The first configuration value, URL or number that the answer changed.
function fixedDifference(source, output, trail = [], key) {
  if (source && typeof source === "object") {
    for (const [name, value] of Object.entries(source)) {
      const found = fixedDifference(
        value,
        output[name],
        [...trail, name],
        Array.isArray(source) ? key : name,
      );
      if (found) return found;
    }
    return null;
  }
  if ((isProse(source) && !FIXED_KEYS.includes(key)) || source === output)
    return null;
  return `${trail.join(".")} (${JSON.stringify(source)} -> ${JSON.stringify(output)})`;
}

function fixedValues(value, trail = [], key, out = []) {
  if (value && typeof value === "object")
    for (const [name, item] of Object.entries(value))
      fixedValues(item, [...trail, name], Array.isArray(value) ? key : name, out);
  else if (isProse(value) && FIXED_KEYS.includes(key))
    out.push(`${trail.join(".")}: ${JSON.stringify(value)}`);
  return out;
}

const markdownIn = (dir, extensions = /\.(md|markdown)$/) =>
  fs.existsSync(dir)
    ? fs
        .readdirSync(dir, { withFileTypes: true })
        .filter((f) => f.isFile() && extensions.test(f.name))
        .map((f) => path.join(dir, f.name))
        .sort()
    : [];

function sources(kind) {
  if (kind === "posts" || kind === "pixels")
    return markdownIn("src/" + (kind === "pixels" ? "photos" : kind)).filter((f) => DATED.test(path.basename(f)));
  if (kind === "pages")
    return [...markdownIn("src/pages"), ...SECTION_PAGES.filter((f) => fs.existsSync(f))];
  // Files with code (not only data) are left out: their translation could not be checked.
  return markdownIn(SCREEN, /\.yaml$/).filter((file) => {
    try {
      return proseIn(parseData(read(file)));
    } catch {
      return false;
    }
  });
}

const targetDir = (kind, code) =>
  path.join(kind === "data" ? SCREEN : "src/" + (kind === "pixels" ? "photos" : kind), code);

function candidates(kind, code, cache) {
  const key = kind + "/" + code;
  if (!cache.has(key)) {
    const dir = targetDir(kind, code);
    const files = fs.existsSync(dir)
      ? fs
          .readdirSync(dir, { recursive: true })
          .filter((f) => /\.(md|markdown|html)$/.test(f))
          .sort()
          .map((f) => path.join(dir, f))
      : [];
    cache.set(key, files.map((file) => [file, frontMatter(read(file))]));
  }
  return cache.get(key);
}

const sourceSlug = (source) => {
  const base = path.basename(source, path.extname(source));
  return base === "index" ? "home" : DATED.exec(base)?.[2] || base;
};

// The existing translation of a file: same ref, or (pages) the same permalink.
function findTarget(kind, code, source, cache) {
  if (kind === "data") {
    const file = path.join(targetDir(kind, code), path.basename(source));
    return fs.existsSync(file) ? file : null;
  }
  if (SECTION_PAGES.includes(source)) {
    const file = path.join(targetDir(kind, code), source.slice(4));
    if (fs.existsSync(file)) return file;
  }
  const data = frontMatter(read(source));
  const ref = String(data.ref || sourceSlug(source));
  const permalink = String(data.permalink || "");
  return (
    candidates(kind, code, cache).find(
      ([, other]) =>
        String(other.ref || "") === ref ||
        (kind === "pages" && permalink && String(other.permalink || "") === permalink),
    )?.[0] || null
  );
}

// missing, copy (same as the source), outdated, current or manual (by hand).
function statusOf(kind, source, target) {
  if (!target) return "missing";
  const src = read(source);
  const dst = read(target);
  const stamp =
    kind === "data"
      ? /^# rawfeed_source: (\S+)/.exec(dst)?.[1]
      : frontMatter(dst)[STAMP_KEY];
  if (stamp)
    return String(stamp) === sourceHash(kind, src) ? "current" : "outdated";
  const same =
    kind === "data"
      ? dst.replace(STAMP_LINE, "").trim() === src.trim()
      : (split(dst)?.[1] || "").trim() === (split(src)?.[1] || "").trim();
  return same ? "copy" : "manual";
}

function ignoreMatch(pattern, source) {
  const base = path.basename(source);
  return (
    source === pattern ||
    base === pattern ||
    path.matchesGlob(source, pattern) ||
    path.matchesGlob(base, pattern)
  );
}

function selectAgent(options) {
  const name = agents.checkAgent(options.agent || options.with);
  const model = options.model || agents.defaultModel(name);
  if (!model)
    fail(
      `OpenCode has no free model available. Choose one with -m (see: ${CLI} ai -a opencode -lm)`,
    );
  // Claude Code accepts aliases and full names; the others list their models.
  if (options.model && name !== "claude") {
    const list = agents.models(name);
    if (list && !list.some((m) => m.id === model))
      warn(
        `[!] ${model} is not in the list of ${agents.TITLES[name]} models (see: ${CLI} ai -a ${name} -lm). Trying it anyway.`,
      );
  }
  if (name === "opencode") return { name, model };
  const effort = (options.effort || agents.DEFAULT_EFFORT).toLowerCase();
  if (!agents.EFFORTS.includes(effort))
    fail("--effort accepts: " + agents.EFFORTS.join(", "));
  return { name, model, effort };
}

const agentLabel = ({ name, model, effort }) =>
  [name, model, effort && "effort " + effort].filter(Boolean).join(" / ");

function selectKinds(kinds, only) {
  if (!only) return kinds;
  const selected = only.split(",").map((value) => {
    const kind = value.trim();
    return kind.endsWith("s") || kind === "data" ? kind : kind + "s";
  });
  if (selected.some((kind) => !KINDS.includes(kind)))
    fail("--only accepts: " + KINDS.join(", "));
  return selected;
}

function report(tasks, label, names, primary, agent, update) {
  console.log(
    paint("bold", `\nTranslations from ${primary} (${agent ? agentLabel(agent) : "dry run"}):`),
  );
  for (const code of [...new Set(tasks.map((task) => task.code))]) {
    const list = tasks.filter((task) => task.code === code);
    console.log(paint("cyan", `\n  ${code} - ${label(code)}`));
    for (const task of list) {
      if (task.status === "current") continue;
      let note = LABELS[task.status];
      if (task.status === "outdated" && !update) note += " (use --update)";
      const mark = task.todo ? paint("green", "+") : paint("yellow", "-");
      console.log(`    ${mark} ${task.source.padEnd(52)} ${note}`);
    }
    const current = list.filter((task) => task.status === "current").length;
    if (current) console.log(`    ${current} file(s) up to date`);
  }
}

function request(task, sourceText, { label, primary, cache }) {
  const kind = {
    posts: "blog post",
    pixels: "photo post (pixel)",
    pages: "page",
    data: "data file with interface texts (a YAML mapping)",
  }[task.kind];
  const lines = [
    `Translate this rawfeed-11ty ${kind} from ${label(primary)} (${primary}) into ${label(task.code)} (${task.code}).`,
    "Source file: " + task.source,
  ];
  if (task.kind === "posts" || task.kind === "pixels") {
    const tags = [
      ...new Set(
        candidates(task.kind, task.code, cache).flatMap(([, data]) =>
          [data.tags || []].flat().map(String),
        ),
      ),
    ]
      .sort()
      .slice(0, 80);
    if (tags.length)
      lines.push(`Tags already used in ${task.code}: ${tags.join(", ")}`);
  }
  if (task.kind === "data") {
    const fixed = fixedValues(parseData(sourceText));
    if (fixed.length)
      lines.push("Keep these configuration values exactly as they are: " + fixed.join("; "));
  } else {
    const permalink = String(frontMatter(sourceText).permalink || "");
    if (!permalink || FIXED_PERMALINKS.includes(permalink))
      lines.push(`Keep \`permalink: ${permalink}\` unchanged.`);
  }
  lines.push("", "Source file between the SOURCE markers:", "<<<SOURCE", sourceText.replace(/\n$/, ""), "SOURCE>>>");
  return lines.join("\n");
}

// The translated file between the markers, tolerating a code fence around it.
function extract(answer) {
  let text = String(answer);
  const start = text.indexOf(OPEN_MARK);
  const finish = start < 0 ? -1 : text.indexOf(CLOSE_MARK, start);
  if (finish >= 0) text = text.slice(start + OPEN_MARK.length, finish);
  text = text.trim();
  if (text.startsWith(OPEN_MARK)) text = text.replace(/^[^\n]*\n/, "").trim();
  if (text.startsWith("```"))
    text = text.replace(/^```[\w-]*\n/, "").replace(/\n```$/, "").trim();
  return text ? text + "\n" : null;
}

// The address in the target language, without accents. Theme addresses stay.
function translatedPermalink(src, out) {
  const original = String(src.permalink || "");
  if (!original || FIXED_PERMALINKS.includes(original)) return original;
  const sourceParts = original.split("/").filter(Boolean);
  let parts = String(out.permalink || "").split("/").filter(Boolean);
  if (parts.length !== sourceParts.length) parts = sourceParts;
  return (
    "/" +
    parts.map((part, i) => slugify(part) || sourceParts[i]).join("/") +
    (original.endsWith("/") ? "/" : "")
  );
}

function uniquePath(file, current) {
  const same = (a, b) => b && path.resolve(a) === path.resolve(b);
  if (!fs.existsSync(file) || same(file, current)) return file;
  const ext = path.extname(file);
  const stem = file.slice(0, -ext.length);
  for (let n = 2; ; n++)
    if (!fs.existsSync(`${stem}-${n}${ext}`)) return `${stem}-${n}${ext}`;
}

function docPath(task, out, permalink) {
  const dir = targetDir(task.kind, task.code);
  if (SECTION_PAGES.includes(task.source)) return path.join(dir, task.source.slice(4));
  const ext = path.extname(task.source);
  const base = path.basename(task.source, ext);
  let name;
  if (task.kind === "pages") {
    const last = String(permalink || "").split("/").filter(Boolean).at(-1);
    name = base === "index" || !last ? base : last;
  } else {
    const [, date, slug] = DATED.exec(base);
    name = `${date}-${slugify(out.title || "") || slug}`;
  }
  return uniquePath(path.join(dir, name + ext), task.target);
}

function writeDoc(task, sourceText, output) {
  const parts = split(output);
  if (!parts) throw new Invalid("the answer has no front matter");
  const [front, body] = parts;
  const [, sourceBody] = split(sourceText);
  const src = frontMatter(sourceText, true);
  const out = frontMatter(output, true);
  if (src.title && !String(out.title || "").trim())
    throw new Invalid("the translated title is empty");
  for (const key of ["layout", "date"])
    if (key in src && String(out[key]) !== String(src[key]))
      throw new Invalid(`the answer changed \`${key}\``);
  const count = (text, pattern) => (text.match(pattern) || []).length;
  if (count(body, /^\s*(```|~~~)/gm) !== count(sourceBody, /^\s*(```|~~~)/gm))
    throw new Invalid("the number of code blocks changed");
  if (count(output, /\{%|\{\{/g) !== count(sourceText, /\{%|\{\{/g))
    throw new Invalid("the number of Liquid tags changed");
  let header = src.ref ? setKey(front, "ref", src.ref) : front;
  header = setKey(header, STAMP_KEY, sourceHash(task.kind, sourceText));
  const permalink = task.kind === "pages" ? translatedPermalink(src, out) : "";
  if (permalink) header = setKey(header, "permalink", permalink);
  const file = docPath(task, out, permalink);
  write(file, `---\n${header}\n---\n${body}`);
  if (task.target && path.resolve(task.target) !== path.resolve(file))
    fs.rmSync(task.target, { force: true });
  return file;
}

function writeData(task, sourceText, output) {
  const text = output.replace(STAMP_LINE, "");
  const src = parseData(sourceText);
  let out;
  try {
    out = parseData(text);
  } catch (e) {
    throw new Invalid(`the answer is not a YAML mapping (${e.message})`);
  }
  if (!sameShape(src, out))
    throw new Invalid("the answer changed the keys of the file");
  const changed = fixedDifference(src, out);
  if (changed) throw new Invalid("the answer changed the fixed value " + changed);
  const file = path.join(targetDir("data", task.code), path.basename(task.source));
  write(file, `# rawfeed_source: ${sourceHash("data", sourceText)}\n${text}`);
  return file;
}

function translateOne(task, agent, instructions, context) {
  // The source keeps a ref, the link between the translations of a post or page.
  if (task.kind !== "data" && !SECTION_PAGES.includes(task.source)) {
    const parts = split(read(task.source));
    if (!parts) throw new Invalid(task.source + " has no front matter");
    if (!frontMatter(read(task.source)).ref)
      write(
        task.source,
        `---\n${setKey(parts[0], "ref", sourceSlug(task.source))}\n---\n${parts[1]}`,
      );
  }
  const sourceText = read(task.source);
  const output = extract(
    agents.call(agent.name, {
      instructions,
      message: request(task, sourceText, context),
      model: agent.model,
      effort: agent.effort,
    }),
  );
  if (!output) throw new Invalid("the answer had no translated file");
  return (task.kind === "data" ? writeData : writeDoc)(task, sourceText, output);
}

function translateAll(todo, agent, context) {
  const text = read(SKILL);
  const instructions = split(text)?.[1] || text;
  let done = 0;
  let failed = 0;
  for (const [index, task] of todo.entries()) {
    process.stdout.write(`[${index + 1}/${todo.length}] ${task.code} ${task.source} ... `);
    try {
      const file = translateOne(task, agent, instructions, context);
      done++;
      console.log(paint("green", "ok -> " + file));
    } catch (e) {
      if (e instanceof agents.AgentError) {
        console.log(paint("red", "failed"));
        // A spent quota or a lost login would make every other file fail too.
        if (e.kind !== "other") {
          if (done) ok(`\n[*] ${done} file(s) translated before stopping.`);
          warn(`[!] ${todo.length - index} file(s) left untranslated. Run the command again later to continue.`);
          const title = agents.TITLES[agent.name];
          throw new Fail(
            e.kind === "quota"
              ? `${title} usage limit reached (quota exhausted or rate limited). Wait for it to reset, or use another model (-m) or agent (-a).\n    ${e.message}`
              : `${title} is not logged in or the session expired. Log in with: ${agents.LOGIN[agent.name]}\n    ${e.message}`,
            { status: e.kind === "quota" ? 2 : 1 },
          );
        }
        console.log(paint("red", "    " + e.message));
      } else if (e instanceof Invalid)
        console.log(paint("red", "skipped: " + e.message));
      else throw e;
      failed++;
    }
  }
  ok(`\n[*] ${done} file(s) translated.`);
  if (!failed) return;
  warn(`[!] ${failed} file(s) were not translated. Run the command again to retry them.`);
  process.exitCode = 1;
}

function installSkill() {
  for (const root of [".claude/skills", ".agents/skills"]) {
    const file = path.join(root, "rawfeed-translate", "SKILL.md");
    if (fs.existsSync(file) && read(file) === read(SKILL))
      ok(`[*] ${file} is up to date`);
    else {
      write(file, read(SKILL));
      ok(":: Installed " + file);
    }
  }
  warn("[!] .claude/skills is read by Claude Code and OpenCode; .agents/skills by Codex and OpenCode.");
}

export async function translate(options, kinds = KINDS) {
  if (options.installSkill) return installSkill();
  const { primary, others, names } = languages();
  const label = (code) =>
    names[code] || NATIVE_NAMES[code] || NATIVE_NAMES[code.split("-")[0]] || code;
  if (!others.length)
    fail(
      "There is no language to translate into: the languages of src/_data/state.json " +
        `have nothing besides ${primary}. Add one with: ${CLI} lang:add <code>`,
    );
  let targets = others;
  if (options.lang) {
    const code = normalizeCode(options.lang);
    if (code === primary)
      fail(options.lang + " is the default language; its files are the source.");
    if (!others.includes(code))
      fail(`Unknown language "${options.lang}". Available: ${others.join(", ")}`);
    targets = [code];
  }
  const selected = selectKinds(kinds, options.only);
  const ignores = (options.ignore || "")
    .split(",")
    .map((p) => p.trim().replace(/^\.\//, ""))
    .filter(Boolean);
  const agent =
    options.agent || options.with || !options.dryRun ? selectAgent(options) : null;

  const cache = new Map();
  const tasks = targets.flatMap((code) =>
    selected.flatMap((kind) =>
      sources(kind).map((source) => {
        if (ignores.some((p) => ignoreMatch(p, source)))
          return { kind, code, source, status: "ignored" };
        const target = findTarget(kind, code, source, cache);
        const status = statusOf(kind, source, target);
        const todo =
          status === "missing" || status === "copy" || (status === "outdated" && Boolean(options.update));
        return { kind, code, source, target, status, todo };
      }),
    ),
  );
  for (const pattern of ignores)
    if (!tasks.some((task) => ignoreMatch(pattern, task.source)))
      warn(`[!] --ignore ${pattern}: no file matches it`);
  report(tasks, label, names, primary, agent, options.update);
  const todo = tasks.filter((task) => task.todo);
  if (!todo.length) return ok("\n[*] Nothing to translate.");
  if (options.dryRun) return warn("\n[!] Dry run: nothing was changed.");
  if (agents.loggedIn(agent.name, agent.model) === false)
    fail(`${agents.TITLES[agent.name]} is not logged in. Log in with: ${agents.LOGIN[agent.name]}`);
  if (!(await confirm(`\nTranslate ${todo.length} file(s) with ${agentLabel(agent)}?`, options.yes)))
    return warn("[!] Canceled.");
  translateAll(todo, agent, { label, primary, cache });
}

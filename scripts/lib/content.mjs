// create:*, restore:*, post:list and post:draft.
import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import YAML from "yaml";
import { ask, confirm, fail, info, ok, paint, read, warn, write } from "./ui.mjs";
import { editYaml, langDir, resolveLang } from "./project.mjs";

const TEMPLATES = new URL("../templates/", import.meta.url);

function folderFor(base, lang) {
  const dir = langDir(base, lang);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
    ok(`:: Folder '${dir}', created!`);
  }
  return dir;
}

// Markdown files below dir (relative paths), in every language folder when deep.
function markdownFiles(dir, deep = true) {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { recursive: deep })
    .filter((file) => /\.(md|markdown)$/.test(file))
    .sort();
}

// Local time of the site (-0300), or the day given in the "date" variable.
function timestamp() {
  const now = new Date(Date.now() - 3 * 3600000).toISOString();
  const day = process.env.date || now.slice(0, 10);
  if (!/^\d{4}-\d\d-\d\d$/.test(day) || !Number.isFinite(Date.parse(day)))
    fail(
      "Error - date format must be YYYY-MM-DD, please check you typed it correctly!",
    );
  return {
    day,
    full: day + " " + (process.env.date ? "00:00:00" : now.slice(11, 19)),
  };
}

export async function create(kind, options) {
  const lang = resolveLang(options.lang);
  const dir = folderFor(
    { draft: "src/drafts", pixel: "src/photos", page: "src/pages" }[kind],
    lang,
  );
  const title = (await ask(paint("blue", `Enter new ${kind} title:\n>>> `))) || "";
  const slug = title
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{Mark}/gu, "")
    .replace(/[^\p{L}\d]+/gu, "-")
    .replace(/^-|-$/g, "");
  if (!slug) fail("The title must contain at least one letter or digit.");
  const { day, full } = timestamp();
  const file = path.join(dir, (kind === "page" ? "" : day + "-") + slug + ".md");
  if (
    fs.existsSync(file) &&
    !(await confirm(
      file + " already exists. Do you want to overwrite?",
      options.yes,
    ))
  )
    fail("Action aborted by user!");
  const data = {
    layout: { draft: "blog/post", pixel: "pixels/post", page: "page" }[kind],
    title,
    date: full + " -0300",
    description: "Description of your post",
    author: null,
  };
  if (kind === "page")
    Object.assign(data, {
      permalink: "/" + slug + "/",
      published: false,
      in_menu: true,
      order: null,
      emoji: "😃",
      update_date: null,
      toc: { enable: false },
    });
  if (kind === "pixel")
    Object.assign(data, {
      image: { path: null, caption: null, width: "100%" },
      toc: { enable: false },
    });
  if (kind === "draft")
    Object.assign(data, {
      comments: false,
      toc: { enable: true },
      update_date: null,
      categories: [],
      tags: ["tag1", "tag2"],
    });
  if (options.ref) data.ref = options.ref;
  console.log(
    (kind === "page" ? ":: " : "") + `Creating new ${kind}: ${file}`,
  );
  const body = `<!-- Write from here your ${kind === "page" ? "page" : "post"} !!! -->`;
  write(file, "---\n" + YAML.stringify(data) + "---\n\n" + body + "\n");
  ok("[*] Created successfully!");
  if (kind === "page")
    warn('[!] Note: Remember to set "published" to "true" to publish.');
}

export async function restore(page, { lang, yes }) {
  const file = path.join(
    folderFor("src/pages", resolveLang(lang)),
    page + ".md",
  );
  if (
    fs.existsSync(file) &&
    !(await confirm(file + " already exists. Do you want to overwrite?", yes))
  )
    fail("Operation canceled by user.");
  write(file, read(new URL(page + ".md", TEMPLATES)));
  editYaml(file, [[["published"], false]], { front: true });
  ok(`[*] Restore ${page} ${file} successfully!`);
  warn('[!] Note: Remember to set "published" to "true" to publish.');
}

export function listPosts(options) {
  const folder =
    options.lang === undefined
      ? "src/posts"
      : langDir("src/posts", resolveLang(options.lang));
  const tag = options.tag?.toLowerCase();
  console.log("\n" + paint(["bold", "blue"], "Blog Posts List"));
  info(`Filters: Tag: ${tag || "None"} | Date: ${options.date || "None"}`);
  console.log("-".repeat(90));
  const files = markdownFiles(folder, options.lang === undefined);
  for (const name of files.reverse()) {
    const file = path.join(folder, name);
    try {
      const text = read(file);
      const { data } = matter(text);
      // Read from the text: a parsed date would shift days with the time zone.
      const date =
        /^date:\s*["']?(\d{4}-\d\d-\d\d)/m.exec(text)?.[1] || "No Date";
      const tags = (data.tags || []).map(String);
      if (tag && !tags.some((t) => t.toLowerCase() === tag)) continue;
      if (options.date && !date.startsWith(options.date)) continue;
      const published =
        data.published !== false
          ? paint("green", "YES")
          : paint("red", "NO ");
      // Padded before coloring: color codes would count as width.
      console.log(
        `${paint("cyan", date.padEnd(12))} | ${published} | ` +
          `${String(data.title || "No Title")
            .slice(0, 29)
            .padEnd(30)} | ${paint("magenta", tags.join(", ") || "none")}`,
      );
    } catch (e) {
      console.log(paint("red", `[x] Error reading ${file}: ${e.message}`));
    }
  }
  console.log("-".repeat(90));
}

function publish(relative) {
  const destination = path.join("src/posts", relative);
  if (fs.existsSync(destination))
    return warn(`[!] The file ${relative} already exists in src/posts`);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.renameSync(path.join("src/drafts", relative), destination);
  ok(`[*] ${relative} moved to src/posts`);
}

export async function publishDraft({ lang }) {
  const only = lang === undefined ? undefined : resolveLang(lang);
  const drafts = markdownFiles("src/drafts").filter(
    (file) =>
      only === undefined || path.dirname(file) === (only === null ? "." : only),
  );
  if (!drafts.length) return warn("No files found in src/drafts");
  info("Select the file to move:\n");
  drafts.forEach((file, i) => console.log(`${i + 1} - ${file}`));
  console.log(`${drafts.length + 1} - move all`);
  console.log(`${drafts.length + 2} - cancel`);
  const choice = Number(await ask(paint("cyan", "\nEnter option number: ")));
  if (choice === drafts.length + 1) {
    drafts.forEach(publish);
    ok("\n[*] All drafts have been moved to src/posts");
  } else if (choice === drafts.length + 2)
    warn("\n[!] Operation canceled by user.");
  else if (Number.isInteger(choice) && drafts[choice - 1])
    publish(drafts[choice - 1]);
  else fail("Invalid option.");
}

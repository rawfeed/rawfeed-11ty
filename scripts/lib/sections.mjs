// home:*, blog:* and pixels:*.
import fs from "node:fs";
import path from "node:path";
import { ok } from "./ui.mjs";
import { editState, editYaml, readState } from "./project.mjs";

export function home(layout) {
  editYaml("src/index.md", [[["layout"], layout]], { front: true });
  ok(
    `Home page changed to '${layout === "home" ? "about" : "blog"}' successfully!`,
  );
}

// The section page at the root and its copies in the language folders, so turning
// a section off also hides it in every language.
function sectionPages(page) {
  const copies = fs.existsSync("src/pages")
    ? fs
        .readdirSync("src/pages", { withFileTypes: true })
        .filter((entry) => entry.isDirectory())
        .map((entry) => path.join("src/pages", entry.name, page.slice(4)))
        .filter((file) => fs.existsSync(file))
        .sort()
    : [];
  return [{ file: page }, ...copies.map((file) => ({ file, optional: true }))];
}
function editSection(page, changes) {
  for (const { file, optional } of sectionPages(page))
    editYaml(file, changes, { front: true, optional });
}

export function toggle(section, enabled) {
  readState(); // fails before any page is changed when the file is broken
  const page = [[["published"], enabled]];
  if (section === "blog") {
    page.push([["pagination", "enabled"], enabled]);
    editSection("src/blog/tags/index.md", [[["published"], enabled]]);
  }
  editSection("src/" + section + "/index.md", page);
  editState((state) => {
    state[section] = { ...state[section], published: enabled };
    if (section === "blog") state.blog.pagination = enabled;
  });
  ok(
    `${section === "blog" ? "Blog" : "Pixels"} ${enabled ? "enabled" : "disabled"} successfully!`,
  );
}

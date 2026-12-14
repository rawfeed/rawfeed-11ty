import fs from "node:fs";
import path from "node:path";
import { codes, defaultLang, prefix } from "../i18n/languages.mjs";
import { load } from "./load.mjs";
import { loadDirectory, postsEnabled, pixelsEnabled } from "./collections.mjs";

const roots = [
  "src/index.md",
  "src/blog/index.md",
  "src/blog/tags/index.md",
  "src/pixels/index.md",
];
const pages = [
  ...roots.map((file) => load(file)),
  ...loadDirectory("src/pages"),
].filter((page) => page.published !== false &&
  (postsEnabled || !["blog/index", "blog/tags", "blog/archive"].includes(page.layout)) &&
  (pixelsEnabled || page.layout !== "pixels/index"));
for (const code of codes.filter((code) => code !== defaultLang)) {
  for (const page of pages.filter(item=>item.lang_code===defaultLang && (roots.includes(item.path) || item.i18n===true))) {
    const localFile = path.join('src/pages',code,page.path.replace(/^src\/(?:pages\/)?/,''));
    if (!fs.existsSync(localFile) && !pages.some(item=>item.url===prefix(code)+page.url)) {
      pages.push({ ...page, url: prefix(code) + page.url, lang_code: code });
    }
  }
}

export { pages };

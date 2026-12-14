import path from "node:path";
import matter from "gray-matter";
import { state, siteConfig } from "../config/settings.mjs";
import { data } from "../config/load.mjs";
import { codes, defaultLang, prefix } from "../i18n/languages.mjs";
import { read } from "./files.mjs";

export function load(file, collection) {
  const entry = matter(read(file));
  const filename = path.basename(file, path.extname(file));
  const titleSlug = filename.replace(/^\d{4}-\d\d-\d\d-/, "");
  const nested = file.split("/");
  const lang =
    nested.length > 3 && codes.includes(nested[2].toLowerCase())
      ? nested[2].toLowerCase()
      : defaultLang;
  // blog:disable and pixels:disable: the files of a disabled section are not published.
  const defaults =
    (collection === "posts" && file.startsWith("src/posts/")) ||
    (collection === "pixels" && file.startsWith("src/photos/"))
      ? { published: (collection === "posts" ? state.blog : state.pixels).published }
      : {};
  const pattern =
    collection === "posts"
      ? siteConfig.permalinks.posts
      : collection === "pixels"
        ? siteConfig.permalinks.pixels
        : "/:title/";
  const dateParts = filename.match(/^(\d{4})-(\d{2})-(\d{2})/);
  const tokens = {
    title: titleSlug,
    slug: entry.data.slug || titleSlug,
    year: dateParts?.[1],
    month: dateParts?.[2],
    day: dateParts?.[3],
    categories: (entry.data.categories || []).join("/"),
  };
  const url = (entry.data.permalink || defaults.permalink || pattern)
    .replace(
      /:(title|slug|year|month|day|categories)\b/g,
      (_, key) => tokens[key] || "",
    )
    .replace(/\/{2,}/g, "/");
  return {
    tags: [],
    categories: [],
    author: data.generic.author,
    ...(collection === "posts"
      ? { layout: "blog/post" }
      : collection === "pixels"
        ? { layout: "pixels/post" }
        : {}),
    ...defaults,
    ...entry.data,
    draft: file.startsWith("src/drafts/"),
    path: file,
    lang_code: lang,
    url: url.startsWith(prefix(lang) + "/") ? url : prefix(lang) + url,
    date: entry.data.date || (dateParts ? dateParts[0] : undefined),
    source: entry.content,
    excerpt: entry.content.split(/\n\s*\n/)[0],
  };
}

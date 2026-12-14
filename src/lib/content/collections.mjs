import { siteConfig, state } from "../config/settings.mjs";
import { codes } from "../i18n/languages.mjs";
import { files } from "./files.mjs";
import { load } from "./load.mjs";

const postsEnabled = state.blog.published !== false;
const pixelsEnabled =
  siteConfig.pixels.output !== false && state.pixels.published !== false;
const loadDirectory = (dir, type) =>
  files(dir)
    .filter((file) => /\.(md|markdown|html)$/.test(file))
    .map((file) => load(file, type))
    .filter(
      (page) => page.published !== false && codes.includes(page.lang_code),
    );
const newest = (a, b) => new Date(b.date) - new Date(a.date);
const posts = postsEnabled
  ? [
      ...loadDirectory("src/posts", "posts"),
      ...(process.env.NODE_ENV === "development" ? loadDirectory("src/drafts", "posts") : []),
    ].sort(newest)
  : [];
const pixels = pixelsEnabled
  ? loadDirectory("src/photos", "pixels").sort(newest)
  : [];

export { loadDirectory, postsEnabled, pixelsEnabled, posts, pixels };

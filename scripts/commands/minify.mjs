import fs from "node:fs";
import path from "node:path";
import { Fail, fail, info, ok, paint, warn } from "../lib/ui.mjs";
import { loadConfig } from "../lib/project.mjs";
import { files } from "../lib/files.mjs";

const QUALITY = { jpeg: 75, webp: 75, avif: 50 };
const formatBytes = (bytes) =>
  bytes >= 1e6
    ? (bytes / 1e6).toFixed(2) + "MB"
    : bytes >= 1e3
      ? (bytes / 1e3).toFixed(2) + "KB"
      : bytes + "B";

// Optimizes each image in place (when smaller) and writes its WebP and AVIF copies.
async function minifyImages(dir, sharp) {
  const images = files(path.join(dir, "assets/images")).filter((f) =>
    /\.(png|jpe?g)$/i.test(f),
  );
  warn("Minifying images...");
  if (!images.length) return console.log("No images found.");
  info(`Found ${images.length} images\n`);
  const generated = new Set();
  let before = 0;
  let after = 0;
  let failed = 0;
  for (const file of images) {
    const size = fs.statSync(file).size;
    const stem = file.slice(0, -path.extname(file).length);
    before += size;
    try {
      // From the original bytes, so the copies do not come from the optimized file.
      const source = fs.readFileSync(file);
      const image = () => sharp(source).rotate();
      const optimized = /\.png$/i.test(file)
        ? await image().png({ compressionLevel: 9 }).toBuffer()
        : await image().jpeg({ quality: QUALITY.jpeg }).toBuffer();
      for (const format of ["webp", "avif"]) {
        const target = stem + "." + format;
        if (generated.has(target)) {
          warn(`  [!] ${target} skipped: already written from another image with the same name`);
          continue;
        }
        await image().toFormat(format, { quality: QUALITY[format] }).toFile(target);
        generated.add(target);
      }
      const smaller = optimized.length < size;
      if (smaller) fs.writeFileSync(file, optimized);
      after += smaller ? optimized.length : size;
      console.log(
        `  ${paint("green", "✔")} ${file} ` +
          (smaller
            ? `(${formatBytes(size)} → ${formatBytes(optimized.length)})`
            : "(kept original: optimized copy is not smaller)"),
      );
    } catch (e) {
      after += size;
      failed++;
      console.log(`  ${paint("red", "✗")} ${file} (failed to optimize: ${e.message.split("\n")[0]})`);
    }
  }
  ok(`\nImages optimized: ${formatBytes(before)} → ${formatBytes(after)} (saved ${formatBytes(before - after)})`);
  if (failed === images.length) throw new Fail(`No images were processed (${failed} failed)`);
}

function reportBuildSize(dir) {
  const sections = new Map();
  let bytes = 0;
  const output = files(dir);
  for (const file of output) {
    const size = fs.statSync(file).size;
    const [top, folder] = path.relative(dir, file).split(path.sep);
    const section = top === "assets" && folder ? "assets/" + folder
      : folder ? top : "Root files";
    sections.set(section, (sections.get(section) || 0) + size);
    bytes += size;
  }
  const format = (size) => size.toLocaleString("en-US") + " bytes";
  info(`Build size (${dir}): ${format(bytes)} in ${output.length} files`);
  for (const [section, size] of [...sections].sort((a, b) => b[1] - a[1])) {
    console.log(`  ${section}: ${format(size)}`);
  }
}

export async function minify(dir = "_site") {
  if (!fs.existsSync(dir)) fail("Build the site first");
  const [
    { default: sharp },
    { minify: compressHtml },
    { minify: compressJs },
    { load },
  ] = await Promise.all([
    import("sharp"),
    import("html-minifier-terser"),
    import("terser"),
    import("cheerio"),
  ]);
  const base = loadConfig().siteConfig.base;
  info("Starting minify process...");
  warn("Minifying JavaScript files...");
  const scripts = files(path.join(dir, "assets/js")).filter((f) => f.endsWith(".js"));
  for (const file of scripts)
    fs.writeFileSync(file, (await compressJs(fs.readFileSync(file, "utf8"))).code);
  if (scripts.length) ok("JavaScript minified successfully!");
  else console.log("No JavaScript files found.");
  await minifyImages(dir, sharp);
  warn("Minifying HTML files...");
  let pictures = 0;
  for (const file of files(dir).filter((f) => f.endsWith(".html"))) {
    const $ = load(fs.readFileSync(file, "utf8"));
    $("img[src]").each((_, e) => {
      if ($(e).closest("pre,code,picture").length || $(e).attr("srcset"))
        return;
      const url = $(e).attr("src");
      if (
        !url.startsWith(base + "/assets/images/") ||
        !/\.(png|jpe?g)$/i.test(url)
      )
        return;
      const variants = ["avif", "webp"]
        .map((ext) => ({ ext, url: url.replace(/\.[^.]+$/, "." + ext) }))
        .filter((v) => fs.existsSync(path.join(dir, v.url.slice(base.length))));
      if (!variants.length) return;
      $(e).wrap("<picture></picture>");
      for (const v of variants)
        $(e).before(
          $("<source>").attr({ type: "image/" + v.ext, srcset: v.url }),
        );
      pictures++;
    });
    fs.writeFileSync(
      file,
      await compressHtml($.html(), {
        removeComments: true,
        collapseWhitespace: true,
        conservativeCollapse: true,
        keepClosingSlash: true,
      }),
    );
  }
  if (pictures) ok(`Pictures: ${pictures} image(s) now offer AVIF/WebP.`);
  ok("HTML minified successfully!");
  ok("\nMinify completed successfully!\n");
  reportBuildSize(dir);
}

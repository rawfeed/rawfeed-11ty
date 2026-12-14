import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fail, ok, warn } from "../lib/ui.mjs";

const BACKUP_FOLDERS = [
  "src",
  "scripts",
  "docs",
  ".eleventy.js",
  "CNAME",
  "package.json",
  "package-lock.json",
  "LICENSE.txt",
  "LICENSE-RAWFEED-ASTRO",
];

// Regular files of a path, without following symlinks.
function regularFiles(target) {
  const stat = fs.lstatSync(target);
  if (stat.isFile()) return [target];
  if (!stat.isDirectory()) return [];
  return fs
    .readdirSync(target)
    .flatMap((name) => regularFiles(path.join(target, name)));
}

export function backup({ destination, append = [] }) {
  if (destination && !fs.statSync(destination, { throwIfNoEntry: false })?.isDirectory())
    fail("Destination directory does not exist: " + destination);
  const folder = destination || "tmp";
  fs.mkdirSync(folder, { recursive: true });
  const now = new Date();
  const stamp = new Date(now - now.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 19)
    .replace("T", "_")
    .replaceAll(":", "-");
  const zip = path.resolve(folder, `backup-${stamp}.zip`);
  const root = fs.realpathSync(".");
  const sources = fs
    .readdirSync(".")
    .filter(
      (name) =>
        BACKUP_FOLDERS.includes(name) ||
        /\.(sh|py|rb|bat|ps1)$|^google.*\.html$/.test(name),
    );
  for (const extra of append) {
    const full = path.resolve(root, extra);
    if (full !== root && !full.startsWith(root + path.sep))
      warn(`[!] Skipped ${extra}: it must be inside the project folder`);
    else if (!fs.existsSync(full)) warn("[!] Warning: Path not found: " + extra);
    else sources.push(path.relative(root, full) || ".");
  }
  const files = [...new Set(sources.flatMap(regularFiles))];
  const result = spawnSync("zip", ["-q", zip, "-@"], {
    input: files.join("\n"),
    stdio: ["pipe", "inherit", "inherit"],
  });
  if (result.error || result.status !== 0)
    fail(
      "Error creating backup: " +
        (result.error?.message || "zip exited with status " + result.status),
    );
  ok("[✓] Backup created successfully: " + path.join(folder, path.basename(zip)));
}

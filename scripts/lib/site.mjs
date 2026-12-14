// serve, build, preview, install, and new.
import os from "node:os";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { CLI, Fail, fail, info, ok, warn } from "./ui.mjs";
import { minify } from "../commands/minify.mjs";

export function run(program, argv) {
  const result = spawnSync(program, argv, { stdio: "inherit" });
  // Stopping a server with Ctrl+C is a normal exit.
  if (result.signal === "SIGINT" || result.status === 130) return;
  if (result.error || result.status !== 0)
    throw new Fail(
      `${[program, ...argv].slice(0, 3).join(" ")} failed` +
        (result.error ? ": " + result.error.message : ""),
      { status: result.status || 1 },
    );
}
const ELEVENTY = "node_modules/@11ty/eleventy/cmd.cjs";
export const eleventy = argv => run(process.execPath, [ELEVENTY, ...argv]);

export async function site(command, args) {
  if (command !== "build") return run(process.execPath, ["scripts/server.mjs", command, ...args]);
  if (args.some(arg => arg === "--help" || arg === "-h")) {
    console.log("Build the production site. --destination <dir> sets the output (default: _site).");
    return eleventy(["--help"]);
  }
  const options = args.map(arg => arg.replace(/^--(?:destination|outDir)(?==|$)/, "--output"));
  const outputFlag = options.findIndex(arg => /^--output(?:=|$)/.test(arg));
  const target = outputFlag < 0 ? "_site" : options[outputFlag].split("=")[1] ?? options[outputFlag + 1];
  if (!target) fail("--destination needs an output directory");
  if (outputFlag >= 0) options.splice(outputFlag, options[outputFlag].includes("=") ? 1 : 2);
  if (options.some(arg => /^--(?:dryrun|to|serve|watch)(?:=|$)/.test(arg))) {
    fail("Use npm run eleventy to change the generator run mode");
  }
  const output = path.resolve(target);
  const protectedPaths = [".", "src", "scripts", "docs", "node_modules", ".git"].map(item => path.resolve(item));
  if (protectedPaths.some(item => output === item || item.startsWith(output + path.sep)) ||
      protectedPaths.slice(1).some(item => output.startsWith(item + path.sep))) fail("Choose a separate output directory");

  const stage = fs.mkdtempSync(path.join(os.tmpdir(), "rawfeed-build-"));
  try {
    eleventy([...options, "--output=" + stage]);
    await minify(stage);
    const files = fs.readdirSync(stage, { recursive: true, withFileTypes: true })
      .filter(entry => entry.isFile())
      .map(entry => path.relative(stage, path.join(entry.parentPath, entry.name)));
    fs.mkdirSync(output, { recursive: true });
    const manifest = path.join(output, ".rawfeed-files.json");
    const previous = fs.existsSync(manifest) ? JSON.parse(fs.readFileSync(manifest, "utf8")) : [];
    for (const name of previous) {
      const file = path.resolve(output, name);
      if (file.startsWith(output + path.sep) && !files.includes(name)) fs.rmSync(file, { force: true });
    }
    for (const name of files) {
      const file = path.join(output, name);
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.copyFileSync(path.join(stage, name), file);
    }
    fs.writeFileSync(manifest, JSON.stringify(files));
  } finally {
    fs.rmSync(stage, { recursive: true, force: true });
  }
}

export function stopServers() {
  const root = fs.realpathSync(".");
  const list = spawnSync("ps", ["-eo", "pid=,args="], { encoding: "utf8" });
  let stopped = 0;
  for (const line of (list.stdout || "").split("\n")) {
    const match = line.trim().match(/^(\d+)\s+\S*node\s+scripts\/server\.mjs\s+(serve|preview)\b/);
    if (!match) continue;
    const pid = Number(match[1]);
    try {
      if (fs.realpathSync(`/proc/${pid}/cwd`) !== root || !alive(pid)) continue;
      process.kill(pid, "SIGTERM");
      stopped++;
    } catch (error) {
      if (!["ENOENT", "ESRCH"].includes(error.code)) throw error;
    }
  }
  info(stopped ? `Stopped ${stopped} Eleventy server(s).` : "No Eleventy server is running in this project.");
}

const alive = (pid) => {
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
};

export function install() {
  info("Installing dependencies...");
  run("npm", ["install"]);
  ok("Dependencies installed successfully!");
}

export function createSite(directory = "my-site", { force }) {
  const target = path.resolve(directory);
  if (target === process.cwd() || process.cwd().startsWith(target + path.sep))
    fail("Choose a separate site directory");
  if (fs.existsSync(target) && !fs.statSync(target).isDirectory())
    fail(directory + " exists and is not a directory.");
  if (fs.existsSync(target) && fs.readdirSync(target).length && !force)
    fail(`Directory ${directory} is not empty!`, {
      hint: `Use the --force flag to proceed: ${CLI} new ${directory} --force`,
    });
  const entries = fs
    .readdirSync(".")
    .filter(
      (name) =>
        !["node_modules", "_site", ".git", ".cache", "tmp", "headers"].includes(
          name,
        ) &&
        !target.startsWith(path.resolve(name) + path.sep) &&
        target !== path.resolve(name),
    );
  fs.mkdirSync(target, { recursive: true });
  const previous = path.join(target, "rawfeed-backup-" + Date.now());
  for (const name of entries) {
    const dest = path.join(target, name);
    if (fs.existsSync(dest)) {
      fs.mkdirSync(previous, { recursive: true });
      fs.renameSync(dest, path.join(previous, name));
      warn(`Moved existing ${name} to ${path.join(previous, name)}`);
    }
    fs.cpSync(name, dest, { recursive: true });
  }
  if (fs.existsSync(previous))
    warn(
      `Previous files were kept in ${previous}. Delete that folder when you no longer need them.`,
    );
  ok("New rawfeed-11ty site created at " + directory);
  info(`Next: cd ${directory} && npm install`);
}

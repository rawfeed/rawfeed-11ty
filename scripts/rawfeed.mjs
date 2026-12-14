#!/usr/bin/env node
// The rawfeed-11ty command line: `npm run rawfeed -- <command>`.
import fs from "node:fs";
import { Command, Option } from "commander";
import { CLI, Fail, closeTerminal, fail, paint, warn } from "./lib/ui.mjs";
import { requireSite, resolveLang } from "./lib/project.mjs";
import { create, listPosts, publishDraft, restore } from "./lib/content.mjs";
import { home, toggle } from "./lib/sections.mjs";
import { addLanguage, removeLanguage } from "./lib/languages.mjs";
import {
  eleventy,
  stopServers,
  createSite,
  install,
  run,
  site,
} from "./lib/site.mjs";
import { backup } from "./commands/backup.mjs";
import { clean } from "./commands/clean.mjs";
import { doctor } from "./commands/doctor.mjs";
import { headers } from "./commands/headers.mjs";
import { minify } from "./commands/minify.mjs";
import { translate } from "./commands/translate.mjs";
import { NAMES, listModels, status } from "./agents/runner.mjs";

const pkg = JSON.parse(
  fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"),
);
const collect = (value, list = []) => [...list, value];

const program = new Command(CLI)
  .description(pkg.name + " commands")
  .version(`${pkg.name} ${pkg.version}`, "-v, --version", "Show the version")
  .helpOption("-h, --help", "Show help")
  .helpCommand("help [command]", "Show help for a command")
  .addHelpText(
    "after",
    `
Help for one command:
  ${CLI} help blog:translate
  ${CLI} blog:translate help
  ${CLI} blog:translate --help`,
  )
  .hook("preAction", (_, action) => {
    if (!["ai", "version"].includes(action.name()))
      requireSite();
  });

// Registers a command, with examples of its use.
function command(name, description, examples = []) {
  const cmd = program.command(name).description(description);
  if (examples.length)
    cmd.addHelpText(
      "after",
      "\nExamples:\n" + examples.map((e) => `  ${CLI} ${e}`).join("\n"),
    );
  return cmd;
}
// Commands whose options, including --help, are Eleventy's.
const forward = (cmd) =>
  cmd
    .argument("[eleventy-options...]", "passed to Eleventy (--help lists them)")
    .allowUnknownOption()
    .helpOption(false);
const withLang = (cmd) =>
  cmd.option("--lang <code>", "content language (default: the site's)");
const withYes = (cmd) => cmd.option("-y, --yes", "do not ask to confirm");

program.commandsGroup("Development:");
forward(
  command("serve", "Start the development server on port 4321", [
    "serve --port 8080",
  ]),
).action((args) => site("serve", args));
forward(
  command("build", "Build and minify the production site", [
    "build --destination public",
  ]),
).action((args) => site("build", args));
forward(command("preview", "Preview the built site")).action((args) =>
  site("preview", args),
);
// `eleventy stop` stops every Eleventy server of this project; other arguments go to Eleventy.
forward(
  command("eleventy", "Run Eleventy, or stop its servers with `eleventy stop`", [
    "eleventy stop",
    "eleventy --help",
  ]),
).action((args) =>
  args.length === 1 && args[0] === "stop" ? stopServers() : eleventy(args),
);
command("test", "Build the site and run the tests").action(() =>
  run("npm", ["test"]),
);
command("install", "Install the dependencies").action(install);

program.commandsGroup("Content:");
for (const kind of ["draft", "page", "pixel"])
  withYes(withLang(command("create:" + kind, "Create a " + kind)))
    .option("--ref <ref>", "identifier shared by the translations")
    .action((options) => create(kind, options));
withLang(command("post:draft", "Move drafts to the posts")).action(
  publishDraft,
);
withLang(
  command("post:list", "List the posts", [
    "post:list --tag=eleventy --date=2026-01",
  ]),
)
  .option("--tag <tag>", "only posts with this tag")
  .option("--date <prefix>", "only posts whose date starts with this")
  .action(listPosts);
for (const page of ["resume", "donate", "contact", "licenses"])
  withYes(
    withLang(command("restore:" + page, "Restore the " + page + " page")),
  ).action((options) => restore(page, options));

program.commandsGroup("Sections:");
command("home:about", "Show the about page as the home page").action(() =>
  home("home"),
);
command("home:blog", "Show the blog as the home page").action(() =>
  home("blog/index"),
);
for (const section of ["blog", "pixels"])
  for (const action of ["enable", "disable"])
    command(
      section + ":" + action,
      (action === "enable" ? "Enable" : "Disable") + " the " + section,
    ).action(() => toggle(section, action === "enable"));

program.commandsGroup("Languages:");
command("lang:add", "Add a secondary language", ["lang:add es"])
  .argument("<code>", "language code")
  .action(addLanguage);
withYes(
  command("lang:rm", "Remove a language and its content", ["lang:rm es"]),
)
  .argument("<code>", "language code")
  .action(removeLanguage);

program.commandsGroup("Translation:");
for (const [name, description, kinds] of [
  ["translate", "Translate posts, pages, pixels and screen data"],
  ["blog:translate", "Translate the posts", ["posts"]],
  ["page:translate", "Translate the pages", ["pages"]],
  ["pixel:translate", "Translate the pixels", ["pixels"]],
  ["config:translate", "Translate the screen data", ["data"]],
]) {
  const cmd = withYes(
    command(name, description, [
      name + " --lang es --dry-run",
      name + " --lang es -a claude",
    ]),
  )
    .option("-l, --lang <code>", "target language (default: all secondary)")
    .option("-a, --agent <agent>", "claude, codex or opencode")
    .addOption(new Option("--with <agent>").hideHelp())
    .option("-m, --model <model>", "model used by the agent")
    .option("-e, --effort <level>", "low, medium or high (default: medium)")
    .option("-i, --ignore <patterns>", "comma-separated files to skip")
    .option("-u, --update", "redo translations whose source changed")
    .option("-n, --dry-run", "list the files without translating");
  if (!kinds)
    cmd
      .option("--only <kinds>", "comma-separated: posts,pages,pixels,data")
      .option("--install-skill", "copy the translation skill for the agents");
  cmd.action((options) => translate(options, kinds));
}
// These two work without "--", so they are shown that way.
const AI = "npm run rawfeed ai";
const AI_USAGE = `Use: ${AI} status   or   ${AI} -a <claude|codex|opencode> -lm`;
command("ai", "AI agents: their status and models")
  .addHelpText("after", `\nExamples:\n  ${AI} status\n  ${AI} -a codex -lm`)
  .argument("[target]", "status, or the agent whose models to list")
  .option("-a, --agent <agent>", "claude, codex or opencode")
  .option("--list-models", "list the models of the agent (also: -lm)")
  .action((target, { agent, listModels: listing }, cmd) => {
    if (target === "status" && !agent && !listing) return status();
    // Without "--", npm keeps -a and -lm, and only the agent name arrives.
    if (target && !agent && NAMES.includes(target)) return listModels(target);
    if (target) fail(AI_USAGE);
    if (agent || listing) return listModels(agent);
    cmd.help();
  });

program.commandsGroup("Maintenance:");
command("new", "Create an independent site copy", ["new ../my-site"])
  .argument("[path]", "site directory (default: my-site)")
  .option("--force", "use a directory that is not empty")
  .action(createSite);
command("doctor", "Check the settings that break a deployed site")
  .argument("[path]", "site directory")
  .option("--html", "check generated HTML for duplicate IDs and missing image alt attributes")
  .option("--assets", "check published source maps")
  .option("--seo", "check canonical URLs on indexable pages")
  .option("--all", "enable all additional checks")
  .action((dir, options) => doctor(dir, options));
command("headers", "Generate security headers for hosting", [
  "headers --target nginx",
])
  .option(
    "-t, --target <targets>",
    "netlify, cloudflare, nginx, caddy or all",
    collect,
  )
  .option("-o, --output <dir>", "output directory (default: headers)")
  .option("--frame-ancestors <sources>", "CSP frame-ancestors")
  .option("--coep <mode>", "credentialless or require-corp")
  .option("--preload", "add preload to HSTS")
  .option("-f, --force", "overwrite existing files")
  .action(headers);
command("minify", "Minify _site/ and create image variants").action(() =>
  minify(),
);
command("backup", "Create a ZIP backup of the site")
  .option("-d, --destination <dir>", "existing directory (default: tmp)")
  .option("-a, --append <path>", "extra path of the project, repeatable", collect)
  .action(backup);
command("clean", "Remove caches and build output")
  .option("--cache", "remove development cache and _site")
  .option("--all", "same as --cache")
  .action((options) => {
    if (!options.cache && !options.all)
      fail("Missing argument.", {
        hint: "Use one of:\n  --all   → clean full project\n  --cache → clean only the cache",
      });
    clean(options.all);
  });
command("clean:cache", "Remove caches and build output").action(() =>
  clean(false),
);
command("clean:all", "Remove caches and build output").action(() =>
  clean(true),
);
command("version", "Show the version").action(() =>
  console.log(`${pkg.name} ${pkg.version}`),
);

// Namespaces that need a task after the colon, with an example.
const TASKS = {
  create: "draft",
  restore: "contact",
  lang: "add",
  home: "about",
  post: "draft",
  blog: "enable",
  pixels: "enable",
  page: "translate",
  config: "translate",
  pixel: "translate",
};

// Adapts the forms Commander cannot parse by itself.
function normalize(argv) {
  if (!argv.length) return ["help"];
  // Commander has no two-letter short options.
  if (argv[0] === "ai" && argv[1] !== "help")
    return argv.map((arg) => (arg === "-lm" ? "--list-models" : arg));
  if (Object.hasOwn(TASKS, argv[0]))
    fail(
      `${argv[0]} needs a task, for example: ${CLI} ${argv[0]}:${TASKS[argv[0]]}`,
      { hint: `See: ${CLI} help` },
    );
  if (argv.length === 2 && argv[1] === "help" && argv[0] !== "help")
    return ["help", argv[0]];
  return argv;
}
try {
  await program.parseAsync(normalize(process.argv.slice(2)), { from: "user" });
} catch (e) {
  console.error(paint("red", "[x] " + e.message));
  if (e.hint) warn(e.hint);
  process.exitCode = e instanceof Fail ? e.status : 1;
} finally {
  closeTerminal();
}

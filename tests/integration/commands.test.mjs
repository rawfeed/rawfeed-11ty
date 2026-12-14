import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { stripVTControlCharacters } from "node:util";
import { spawnSync } from "node:child_process";

test("creates an independent site and manages its content and settings", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rawfeed-cli-"));
  const cli = path.resolve("scripts/rawfeed.mjs");
  const run = (cwd, args, input, env = {}) => {
    const result = spawnSync(process.execPath, [cli, ...args], {
      cwd,
      input,
      encoding: "utf8",
      env: { ...process.env, ...env },
    });
    assert.equal(result.status, 0, result.stderr);
    return result.stdout;
  };
  try {
    run(process.cwd(), ["new", root]);
    run(root, ["create:draft"], "Astro fixture\n", { date: "2026-01-02" });
    const output = run(root, ["post:draft"], "2\n");
    assert.match(output, /astro-fixture/);
    assert.match(
      run(root, ["post:list", "--date=2026-01-02"]),
      /Astro fixture/,
    );
    run(root, ["create:page"], "Example Page\n");
    assert.match(
      fs.readFileSync(path.join(root, "src/pages/example-page.md"), "utf8"),
      /published: false/,
    );
    run(root, ["create:pixel"], "An image\n");
    run(root, ["restore:contact", "-y"]);
    run(root, ["home:blog"]);
    run(root, ["blog:disable"]);
    run(root, ["pixels:disable"]);
    run(root, ["lang:add", "es"]);
    assert.ok(fs.existsSync(path.join(root, "src/pages/es/blog/tags/index.md")));
    assert.match(run(root, ["blog:translate", "-l", "es", "-n"]), /es - [\s\S]*missing/);
    const bin = path.join(root, "test-bin");
    fs.mkdirSync(bin);
    const mock = path.join(bin, "claude");
    fs.writeFileSync(
      mock,
      "#!/usr/bin/env node\n" +
        "import fs from 'node:fs';const prompt=fs.readFileSync(0,'utf8');" +
        "if(process.argv[2]==='auth'){console.log('{\\\"loggedIn\\\":true}');process.exit(0)}" +
        "const source=prompt.split('<<<SOURCE\\n').pop().split('\\nSOURCE>>>')[0];" +
        "console.log('<<<RAWFEED_TRANSLATION\\n'+source.replace(/^title:.*$/m,'title: Prueba')+'\\nRAWFEED_TRANSLATION>>>');",
      { mode: 0o755 },
    );
    const mockEnv = { PATH: bin + path.delimiter + process.env.PATH };
    const ignored = fs
      .readdirSync(path.join(root, "src/posts"))
      .filter((f) => f.endsWith(".md") && !f.includes("astro-fixture"))
      .join(",");
    run(
      root,
      ["blog:translate", "-a", "claude", "-l", "es", "-y", "-i", ignored],
      undefined,
      mockEnv,
    );
    const target = path.join(root, "src/posts/es/2026-01-02-prueba.md");
    assert.match(fs.readFileSync(target, "utf8"), /rawfeed_source:/);
    assert.match(
      fs.readFileSync(
        path.join(root, "src/posts/2026-01-02-astro-fixture.md"),
        "utf8",
      ),
      /ref: "astro-fixture"/,
    );
    assert.match(
      run(root, ["blog:translate", "-l", "es", "-n", "-i", ignored]),
      /Nothing to translate/,
    );
    const before = fs.readFileSync(target, "utf8");
    fs.appendFileSync(
      path.join(root, "src/posts/2026-01-02-astro-fixture.md"),
      "Updated text.\n",
    );
    fs.writeFileSync(mock, "#!/bin/sh\necho invalid-output\n");
    const failed = spawnSync(
      process.execPath,
      [
        cli,
        "blog:translate",
        "-a",
        "claude",
        "-l",
        "es",
        "-y",
        "--update",
        "-i",
        ignored,
      ],
      { cwd: root, encoding: "utf8", env: { ...process.env, ...mockEnv } },
    );
    assert.equal(failed.status, 1);
    assert.equal(fs.readFileSync(target, "utf8"), before);
    fs.writeFileSync(mock, "#!/bin/sh\nexit 2\n");
    const unauthorized = spawnSync(
      process.execPath,
      [
        cli,
        "blog:translate",
        "-a",
        "claude",
        "-l",
        "es",
        "-y",
        "--update",
        "-i",
        ignored,
      ],
      { cwd: root, encoding: "utf8", env: { ...process.env, ...mockEnv } },
    );
    assert.equal(unauthorized.status, 1);
    assert.equal(fs.readFileSync(target, "utf8"), before);
    run(root, ["headers", "-t", "nginx"]);
    assert.match(
      fs.readFileSync(
        path.join(root, "headers/nginx/rawfeed-headers.conf"),
        "utf8",
      ),
      /Strict-Transport-Security/,
    );
    run(root, ["lang:rm", "es", "-y"]);
    assert.ok(!fs.existsSync(path.join(root, "src/pages/es")));
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("shows help for every command", () => {
  const cli = (...args) =>
    spawnSync(process.execPath, ["scripts/rawfeed.mjs", ...args], {
      encoding: "utf8",
    });
  const help = (...args) => {
    const result = cli(...args);
    assert.equal(result.status, 0, args.join(" ") + ": " + result.stderr);
    return result.stdout;
  };
  const expected = help("help", "blog:translate");
  assert.match(expected, /Usage: npm run rawfeed -- blog:translate \[options\]/);
  assert.match(expected, /--dry-run/);
  assert.equal(help("blog:translate", "--help"), expected);
  assert.equal(help("blog:translate", "help"), expected);
  assert.match(help(), /Translation:/);
  assert.match(help("help", "lang:rm"), /npm run rawfeed -- lang:rm \[options\] <code>/);
  assert.match(help("-v"), /^rawfeed-11ty \d/);
  assert.equal(help("version"), help("-v"));
  // RAWFeed uses one command dispatcher and exposes shortcuts for development.
  const { scripts } = JSON.parse(fs.readFileSync("package.json", "utf8"));
  assert.deepEqual(Object.keys(scripts).sort(), [
    "build",
    "eleventy",
    "preview",
    "rawfeed",
    "serve",
    "test",
    "update",
  ]);
  const unknown = cli("blog:translate", "--nope");
  assert.equal(unknown.status, 1);
  assert.match(unknown.stderr, /unknown option/);
  assert.equal(cli("blog:translate", "es").status, 1);
});

// A copy of the site, a way to run the CLI in it and fake AI agents on the PATH.
function site(t) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "rawfeed-cli-"));
  t.after(() => fs.rmSync(root, { recursive: true, force: true }));
  const cli = path.resolve("scripts/rawfeed.mjs");
  const bin = path.join(root, "test-bin");
  const run = (args, { input, cwd = root, status = 0 } = {}) => {
    const result = spawnSync(process.execPath, [cli, ...args], {
      cwd,
      input,
      encoding: "utf8",
      env: {
        ...process.env,
        ANTHROPIC_API_KEY: "test",
        PATH: bin + path.delimiter + process.env.PATH,
      },
    });
    assert.equal(
      result.status,
      status,
      args.join(" ") + "\n" + result.stdout + result.stderr,
    );
    return result.stdout + result.stderr;
  };
  run(["new", root], { cwd: process.cwd() });
  fs.mkdirSync(bin, { recursive: true });
  const agent = (name, script) =>
    fs.writeFileSync(path.join(bin, name), "#!/bin/sh\n" + script + "\n", {
      mode: 0o755,
    });
  const file = (name) => fs.readFileSync(path.join(root, name), "utf8");
  return { root, run, agent, file };
}

test("shows the AI agents and their models with the ai command", (t) => {
  const { run, agent } = site(t);
  agent("claude", "exit 0");
  const output = run(["ai", "-a", "claude", "-lm"]);
  assert.match(output, /Models of Claude Code/);
  assert.match(stripVTControlCharacters(output), /\* haiku {2}fastest/);
  assert.equal(run(["ai", "--agent", "claude", "--list-models"]), output);
  // What the script receives from "npm run rawfeed ai -a claude -lm".
  assert.equal(run(["ai", "claude"]), output);
  assert.match(run(["ai", "status"]), /AI agents for translation/);
  assert.match(run(["ai"]), /npm run rawfeed ai -a codex -lm/);
  assert.equal(run(["ai", "help"]), run(["help", "ai"]));
  assert.match(run(["ai", "nope"], { status: 1 }), /ai status/);
  assert.match(run(["ai", "-a", "nope", "-lm"], { status: 1 }), /Unknown AI agent/);
  assert.match(run(["ai", "-lm"], { status: 1 }), /Choose the AI agent/);
  for (const removed of [["ai:models"], ["ai:status"], ["-a", "claude", "-lm"]])
    run(removed, { status: 1 });
  assert.match(run(["create"], { status: 1 }), /create needs a task/);
});

test("switches sections off in every language", (t) => {
  const { run, file } = site(t);
  run(["lang:add", "pt_BR"]);
  run(["lang:add", "es"]);
  assert.match(run(["blog:disable"]), /Blog disabled successfully/);
  run(["pixels:disable"]);
  for (const page of ["src/blog/index.md", "src/pages/es/blog/index.md"])
    assert.match(file(page), /published: false/, page);
  assert.match(file("src/pages/es/pixels/index.md"), /published: false/);
  const state = () => JSON.parse(file("src/_data/state.json"));
  assert.deepEqual(state().languages, ["en-us", "pt-br", "es"]);
  assert.deepEqual(state().blog, { published: false, pagination: false });
  assert.deepEqual(state().pixels, { published: false });
  run(["blog:enable"]);
  run(["pixels:enable"]);
  assert.deepEqual(state().blog, { published: true, pagination: true });
  assert.deepEqual(state().pixels, { published: true });
  assert.match(run(["lang:rm", "es"], { input: "n\n" }), /Canceled/);
  assert.match(run(["lang:rm", "es", "-y"]), /Removed src\/pages\/es\//);
  assert.deepEqual(state().languages, ["en-us", "pt-br"]);
  assert.match(run(["lang:rm", "es"]), /nothing of es/);
  assert.match(run(["post:list"]), /Blog Posts List/);
});

test("stops translating when the agent quota is spent", (t) => {
  const { run, agent } = site(t);
  run(["lang:add", "es"]);
  agent("claude", "echo 'usage limit reached' >&2; exit 1");
  const output = run(["blog:translate", "-a", "claude", "-l", "es", "-y"], {
    status: 2,
  });
  assert.match(output, /usage limit reached/);
  assert.match(output, /left untranslated/);
});

test("checks the site, writes headers and backs it up", (t) => {
  const { root, run, file } = site(t);
  assert.match(run(["doctor"]), /\[ok\] robots|0 error\(s\)/);
  assert.match(run(["headers"]), /COEP is not set/);
  assert.match(file("headers/netlify/_headers"), /Generated by/);
  assert.match(run(["headers"], { status: 1 }), /already exists/);
  assert.match(run(["headers", "-f", "-t", "x"], { status: 1 }), /unknown target/);
  fs.symlinkSync("/etc/hostname", path.join(root, "src/assets", "link"));
  assert.match(run(["backup", "-a", "/etc"]), /must be inside the project/);
  assert.match(run(["backup", "-d", "missing"], { status: 1 }), /does not exist/);
  assert.match(run(["clean"], { status: 1 }), /Missing argument/);
  assert.match(run(["clean", "--all"]), /No items to clean/);
  const empty = path.join(root, "test-bin");
  assert.match(run(["doctor"], { cwd: empty, status: 1 }), /src\/_data\/site\.yaml or src\/_data\/state\.json not found/);
});

test("translates the interface texts of src/_data/screen and rejects code in the answer", (t) => {
  const { root, run, file } = site(t);
  fs.symlinkSync(path.resolve("node_modules"), path.join(root, "node_modules"), "junction");
  assert.equal(fs.existsSync(path.join(root, "_data")), false);
  run(["lang:add", "es"]);
  // A fake Claude Code that answers with the source, after a replacement.
  const mock = (from, to) =>
    fs.writeFileSync(
      path.join(root, "test-bin", "claude"),
      "#!/usr/bin/env node\n" +
        "import fs from 'node:fs';const prompt=fs.readFileSync(0,'utf8');" +
        "if(process.argv[2]==='auth'){console.log('{\\\"loggedIn\\\":true}');process.exit(0)}" +
        "const source=prompt.split('<<<SOURCE\\n').pop().split('\\nSOURCE>>>')[0];" +
        `console.log('<<<RAWFEED_TRANSLATION\\n'+source.replace(${JSON.stringify(from)},${JSON.stringify(to)})+'\\nRAWFEED_TRANSLATION>>>');`,
      { mode: 0o755 },
    );
  const only = (name) => [
    "config:translate", "-a", "claude", "-l", "es", "-y", "-i",
    fs.readdirSync(path.join(root, "src/_data/screen")).filter((f) => f.endsWith(".yaml") && f !== name).join(","),
  ];
  mock("subtitle: posts", "subtitle: entradas");
  run(only("blog.yaml"));
  const blog = file("src/_data/screen/es/blog.yaml");
  assert.match(blog, /^# rawfeed_source: \w+\n/);
  assert.match(blog, /subtitle: entradas/);
  assert.match(run(["config:translate", "-l", "es", "-n"]), /1 file\(s\) up to date/);
  // An answer with code is never written, nor run.
  const before = file("src/_data/screen/es/footer.yaml");
  mock("title: rawfeed-11ty", "title: [broken");
  assert.match(run(only("footer.yaml"), { status: 1 }), /not a YAML mapping/);
  assert.equal(file("src/_data/screen/es/footer.yaml"), before);
  run(["build"]);
  assert.match(file("_site/es/blog/index.html"), /entradas/);
  assert.doesNotMatch(file("_site/blog/index.html"), /entradas/);
});

test("reads url, base and section settings", (t) => {
  const { root, run, file } = site(t);
  fs.symlinkSync(path.resolve("node_modules"), path.join(root, "node_modules"), "junction");
  const settings = path.join(root, "src/_data/site.yaml");
  fs.writeFileSync(
    settings,
    file("src/_data/site.yaml")
      .replace('url: ""', "url: https://example.com")
      .replace('base: ""', "base: /sub"),
  );
  const theme = "src/_data/theme.yaml";
  fs.writeFileSync(path.join(root, theme), file(theme)
    .replace("light: {}", "light: { background: '#123456', text: '#eeeeee' }")
    .replace("dark: {}", "dark: { background: '#234567', border: 'invalid' }"));
  run(["pixels:disable"]);
  fs.writeFileSync(path.join(root, "src/pages/undated.md"), "---\nlayout: page\ntitle: Undated page\n---\nAn undated page.\n");
  run(["build"]);
  assert.match(file("_site/undated/index.html"), /An undated page/);
  assert.doesNotMatch(file("_site/undated/index.html"), /dt-published/);
  assert.match(file("_site/sitemap.xml"), /https:\/\/example\.com\/sub\/blog\//);
  assert.doesNotMatch(file("_site/sitemap.xml"), /\/pixels\//);
  assert.match(file("_site/robots.txt"), /^Sitemap: https:\/\/example\.com\/sub\/sitemap\.xml$/m);
  assert.match(file("_site/index.html"), /--bg-color:#123456;--text-color:#eeeeee/);
  assert.match(file("_site/index.html"), /--bg-color:#234567/);
  assert.doesNotMatch(file("_site/index.html"), /--border-color:invalid/);
  assert.match(file("_site/index.html"), /href="\/sub\/blog\//);
  // Exit 1: the licenses page links to /pixels/, which is disabled here.
  assert.match(run(["doctor"], { status: 1 }), /url is https:\/\/example\.com[\s\S]*base is \/sub/);
  fs.writeFileSync(path.join(root, "_config.yml"), "url: ''\n");
  assert.match(run(["doctor"], { status: 1 }), /_config\.yml is no longer read/);
});

test("shows the pub menu link only when pub/ has published files", (t) => {
  const { root, run } = site(t);
  fs.symlinkSync(path.resolve("node_modules"), path.join(root, "node_modules"), "junction");
  fs.rmSync(path.join(root, "src/pub"), { recursive: true, force: true });
  const build = () => {
    run(["build"]);
    return fs.readFileSync(path.join(root, "_site/index.html"), "utf8");
  };
  assert.doesNotMatch(build(), /href="\/pub\/"/);
  fs.mkdirSync(path.join(root, "src/pub/notes"), { recursive: true });
  fs.writeFileSync(path.join(root, "src/pub/notes/a.txt"), "hello");
  fs.writeFileSync(path.join(root, "src/pub/.hidden"), "x");
  assert.match(build(), /href="\/pub\/"[^>]*>pub</);
  assert.match(
    fs.readFileSync(path.join(root, "_site/pub/index.html"), "utf8"),
    /notes\//,
  );
  assert.match(
    fs.readFileSync(path.join(root, "_site/pub/notes/index.html"), "utf8"),
    /a\.txt/,
  );
  assert.equal(fs.existsSync(path.join(root, "_site/pub/.hidden")), false);
});

test("hides the description and tags of the blog list when blog.list turns them off", (t) => {
  const { root, run, file } = site(t);
  fs.symlinkSync(path.resolve("node_modules"), path.join(root, "node_modules"), "junction");
  const settings = path.join(root, "src/_data/screen/blog.yaml");
  fs.writeFileSync(
    settings,
    file("src/_data/screen/blog.yaml")
      .replace("description: true", "description: false")
      .replace("tags: true", "tags: false"),
  );
  run(["build"]);
  assert.match(file("_site/blog/index.html"), /blog-list__item/);
  assert.doesNotMatch(file("_site/blog/index.html"), /blog-list__(description|tags)/);
});

test("uses the same index and post item in the tag, category and archive pages", (t) => {
  const { root, run, file } = site(t);
  fs.symlinkSync(path.resolve("node_modules"), path.join(root, "node_modules"), "junction");
  for (const name of ["archive", "categories"]) {
    const page = path.join(root, `src/pages/${name}.md`);
    const source = fs.readFileSync(page, "utf8")
      .replace(/^published:.*$/m, "published: true")
      .replace(/^permalink:.*$/m, `permalink: /${name}/`);
    fs.writeFileSync(page, source);
  }
  run(["build"]);
  // The categories page lists the categories; each one has a page of its own.
  const categories = file("_site/categories/index.html");
  assert.match(categories, /<a class="term-index__link" href="\/categories\/codeblocks\/"><span class="term-index__name">codeblocks<span aria-hidden="true"[^>]*>\/<\/span><\/span><span class="term-index__leader" aria-hidden="true"[^>]*><\/span><small>2<\/small><\/a>/);
  assert.doesNotMatch(categories, /blog-list__item/);
  const category = file("_site/categories/codeblocks/index.html");
  assert.equal(category.match(/class="blog-list__item/g).length, 2);
  assert.match(category, /class="posts_by_tag__title"[^>]*>\[&nbsp;codeblocks <small>\(2\)<\/small>&nbsp;\]</);
  assert.match(category, /class="menu-active" href="\/categories\/"/);
  assert.match(file("_site/blog/tags/index.html"), /href="\/blog\/tags\/chart\/"><span class="term-index__hash"[^>]*>#<\/span><span class="term-index__name">chart<\/span><small>2<\/small><\/a>/);
  assert.match(file("_site/archive/index.html"), /href="#year-2025">2025<\/a> <small>\(\d+\)<\/small>/);
  for (const name of ["blog", "blog/tags/chart", "archive", "categories/codeblocks"]) {
    const html = file(`_site/${name}/index.html`);
    // The title link is inside a block of its own, so its hover background covers only the text.
    assert.match(html, /<div>\s*<a class="(blog-list__link|posts_by_tag__list__link)"/, name);
    assert.match(html, /class="blog-list__description"/, name);
    assert.match(html, /class="blog-list__tags"/, name);
  }
});

test("stops the Eleventy servers of the project, and says so when there are none", (t) => {
  const { run } = site(t);
  assert.match(run(["eleventy", "stop"]), /No Eleventy server is running in this project/);
});

test("doctor reports optional checks against a built site", (t) => {
  const { root, run } = site(t);
  fs.mkdirSync(path.join(root, "_site"));
  fs.writeFileSync(path.join(root, "_site/index.html"),
    '<meta name="robots" content="index"><div id="same"></div><div id="same"></div><img><script src="/example.js"></script>');
  fs.writeFileSync(path.join(root, "_site/example.js"), '//# sourceMappingURL=example.js.map');
  assert.doesNotMatch(run(["doctor"]), /duplicate ID/);
  const result = run(["doctor", "--all"], { status: 1 });
  assert.match(result, /duplicate ID "same"/);
  assert.match(result, /image\(s\) without alt text/);
  assert.match(result, /missing source map example\.js\.map/);
  assert.match(result, /expected one canonical URL/);
});

import fs from "node:fs";
import path from "node:path";
import { CLI, paint } from "../lib/ui.mjs";
import { CONFIG, SCREEN, loadConfig } from "../lib/project.mjs";
import { parseData } from "../lib/parse-data.mjs";
import { files } from "../lib/files.mjs";

const text = (value) => String(value ?? "").trim();

function checkUrls({ siteConfig }, add) {
  const url = text(siteConfig.url);
  const baseurl = text(siteConfig.base);
  if (!url)
    add("warn", "url", "url is empty in src/_data/site.yaml: canonical links, social previews and the robots.txt Sitemap line need it (e.g. https://example.com)");
  else if (!/^https?:\/\/[^/\s]+$/.test(url))
    add("error", "url", `url "${url}" must be a scheme and host with no path or trailing slash (e.g. https://example.com)`);
  else if (url.startsWith("http://") && !/^http:\/\/(localhost|127\.0\.0\.1)/.test(url))
    add("warn", "url", "url uses http://; use https:// for a public site");
  else add("ok", "url", "url is " + url);
  if (!baseurl)
    add("ok", "base", "base is empty (site at the root of the domain)");
  else if (!/^\/[^/].*[^/]$|^\/[^/]$/.test(baseurl) || baseurl.includes(" "))
    add("error", "base", `base "${baseurl}" must start with / and have no trailing slash (e.g. /my-site)`);
  else add("ok", "base", "base is " + baseurl);
}

function checkRobots(root, add) {
  const file = path.join(root, "src", "robots.txt");
  if (!fs.existsSync(file)) return add("warn", "robots", "robots.txt not found");
  const body = fs.readFileSync(file, "utf8");
  if (body.includes("your_website_URL"))
    add("error", "robots", "robots.txt still has the placeholder your_website_URL in its Sitemap line");
  else if (/^\s*Disallow:\s*\/\s*$/m.test(body))
    add("error", "robots", "robots.txt has 'Disallow: /': search engines are blocked from the whole site");
  else add("ok", "robots", "robots.txt found");
  if (/^\s*Disallow:\s*\/assets\/(css|js)/im.test(body))
    add("warn", "robots", "robots.txt blocks /assets/css or /assets/js: search engines need them to render the pages");
  if (!/^\s*Sitemap:/im.test(body) && !/\{\{.*sitemap.*\}\}/i.test(body))
    add("warn", "robots", "robots.txt has no Sitemap line");
}

// Internal links and images of the built site that point to a missing file.
async function checkLinks(root, config, add) {
  const site = path.resolve(root, "_site");
  if (!fs.existsSync(site))
    return add("warn", "links", `_site/ not found: run \`${CLI} build\` to check for broken links`);
  if (!fs.existsSync(path.join(site, "sitemap.xml")))
    add("warn", "sitemap", "_site/sitemap.xml not found: build the site first");
  else add("ok", "sitemap", "_site/sitemap.xml found");
  const baseurl = text(config.siteConfig.base).replace(/\/$/, "");
  const broken = new Set();
  for (const file of files(site).filter((f) => f.endsWith(".html")).sort()) {
    const html = fs
      .readFileSync(file, "utf8")
      .replace(/<!--[\s\S]*?-->|<(script|style|pre|code)\b[\s\S]*?<\/\1>/gi, "");
    for (const [, target] of html.matchAll(/\b(?:href|src)\s*=\s*"([^"]*)"/gi)) {
      if (!target || /^(#|\/\/|[a-z][a-z0-9+.-]*:)/i.test(target)) continue;
      let link = target.split(/[?#]/)[0];
      if (!link) continue;
      if (baseurl && link.startsWith(baseurl + "/")) link = link.slice(baseurl.length);
      let full = link.startsWith("/")
        ? path.join(site, link)
        : path.resolve(path.dirname(file), link);
      if (full !== site && !full.startsWith(site + path.sep)) continue;
      if (!fs.existsSync(full)) {
        try {
          full = decodeURIComponent(full);
        } catch {}
      }
      const stat = fs.statSync(full, { throwIfNoEntry: false });
      const found =
        (stat && (!stat.isDirectory() || fs.existsSync(path.join(full, "index.html")))) ||
        fs.existsSync(full + ".html");
      if (!found) broken.add(`${path.relative(site, file)}: ${target}`);
    }
  }
  if (!broken.size) return add("ok", "links", "no broken internal links in _site/");
  const shown = [...broken].slice(0, 10);
  const more = broken.size - shown.length;
  add("error", "links", `${broken.size} broken internal link(s):\n      ${shown.join("\n      ")}${more ? `\n      ... and ${more} more` : ""}`);
}

function checkHead({ services: head }, add) {
  const captcha = head.captcha || {};
  const provider = text(captcha.provider).toLowerCase();
  const appsUrl = text(head.google?.apps_script?.url);
  if (!provider)
    add("ok", "contact", "contact form is off (services.captcha.provider is empty)");
  else if (!["fraud_defense", "turnstile"].includes(provider))
    add("error", "contact", `captcha.provider "${provider}" is not fraud_defense or turnstile`);
  else {
    const key = text(captcha[provider]?.site_key);
    if (!key) add("error", "contact", `captcha.${provider}.site_key is empty: the form will not work`);
    if (!appsUrl) add("error", "contact", "google.apps_script.url is empty: the form has nowhere to send messages");
    if (key && appsUrl) add("ok", "contact", `contact form: ${provider}, key and Apps Script URL set`);
  }
  const analytics = head.google?.analytics || {};
  if (analytics.enable === true && !text(analytics.id))
    add("warn", "analytics", "Google Analytics is enabled but google.analytics.id is empty");
}

function checkComments(root, add) {
  const file = path.join(root, SCREEN, "blog.yaml");
  const blog = fs.existsSync(file) ? parseData(fs.readFileSync(file, "utf8")) : {};
  const comments = blog?.blog?.post?.comments || {};
  const provider = text(comments.provider).toLowerCase();
  if (!provider) add("ok", "comments", "comments are off");
  else if (provider === "giscus") {
    const missing = ["repo", "repo_id", "category_id"].filter((key) => !text(comments.giscus?.[key]));
    if (!missing.length) add("ok", "comments", "comments: giscus is set up");
    else add("warn", "comments", `comments: giscus is the provider but these are empty: ${missing.join(", ")}. No comment box is shown (fill them in, or ignore this if you do not want comments)`);
  } else if (provider === "disqus") {
    if (text(comments.disqus?.shortname)) add("ok", "comments", "comments: disqus is set up");
    else add("warn", "comments", "comments: disqus is the provider but shortname is empty, so no comment box is shown");
  } else add("error", "comments", `blog.post.comments.provider "${provider}" is not giscus or disqus`);
}

export async function doctor(root = ".", options = {}) {
  const findings = [];
  const add = (level, area, message) => findings.push({ level, area, message });
  for (const folder of ["_sass", "_includes"])
    if (fs.existsSync(path.join(root, folder)))
      add("warn", "site", `${folder}/ moved to src/${folder === "_sass" ? "styles" : "_includes"}/: move it and set sass.sass_dir in src/_data/theme.yaml`);
  if (fs.existsSync(path.join(root, "_config.yml")))
    add("warn", "site", "_config.yml is no longer read: move your settings to src/_data/ and delete it");
  if (!fs.existsSync(path.join(root, CONFIG)))
    add("error", "site", `${CONFIG} not found: run this command in the folder of your site`);
  else {
    let config;
    try {
      config = loadConfig(root);
    } catch (e) {
      add("error", "site", "invalid configuration: " + e.message.split("\n")[0]);
    }
    if (config) {
      checkUrls(config, add);
      checkRobots(root, add);
      await checkLinks(root, config, add);
      await checkBuild(root, config, options, add);
      checkHead(config, add);
      try {
        checkComments(root, add);
      } catch (e) {
        
        add("error", "comments", `${SCREEN}/blog.yaml: ${e.message}`);
      }
    }
  }
  const marks = {
    ok: paint("green", "[ok]"),
    warn: paint("yellow", "[!] "),
    error: paint("red", "[x] "),
  };
  for (const { level, area, message } of findings)
    console.log(`${marks[level]} ${area}: ${message}`);
  const count = (level) => findings.filter((f) => f.level === level).length;
  console.log(`\n${count("error")} error(s), ${count("warn")} warning(s).`);
  if (count("error")) process.exitCode = 1;
}


async function checkBuild(root, config, options, add) {
  const checks = ['html', 'assets', 'seo'].filter(area => options.all || options[area]);
  if (!checks.length) return;

  const _site = path.join(root, '_site');
  if (!fs.existsSync(_site)) {
    for (const area of checks) add('warn', area, '_site/ not found. Build the site first.');
    return;
  }

  const output = files(_site).sort();
  const issues = Object.fromEntries(checks.map(area => [area, []]));
  if (issues.html || issues.seo) {
    const { load } = await import('cheerio');
    const siteUrl = text(config.siteConfig.url);
    for (const file of output.filter(name => name.endsWith('.html'))) {
      const name = path.relative(_site, file);
      const $ = load(fs.readFileSync(file, 'utf8'));
      if (issues.html) {
        const seen = new Set();
        const duplicates = new Set();
        for (const node of $('[id]').toArray()) {
          const id = $(node).attr('id');
          if (seen.has(id)) duplicates.add(id);
          seen.add(id);
        }
        for (const id of duplicates) issues.html.push(`${name}: duplicate ID "${id}"`);
        const missingAlt = $('img:not([alt])').length;
        if (missingAlt) issues.html.push(`${name}: ${missingAlt} image(s) without alt text`);
      }
      if (issues.seo && name !== '404.html' && $('meta[name="robots"]').length &&
          !$('meta[name="robots"]').toArray().some(node => /\bnoindex\b/i.test($(node).attr('content') || ''))) {
        const links = $('link[rel="canonical"]');
        const href = links.attr('href') || '';
        if (links.length !== 1 || !href.trim()) issues.seo.push(`${name}: expected one canonical URL`);
        else if (siteUrl && !URL.canParse(href)) issues.seo.push(`${name}: canonical URL must be absolute`);
      }
    }
  }

  if (issues.assets) {
    for (const file of output.filter(name => /\.(css|js)$/.test(name))) {
      const source = fs.readFileSync(file, 'utf8');
      const map = source.match(/(?:\/\*#|\/\/#)\s*sourceMappingURL=([^\s*]+)\s*(?:\*\/)?\s*$/)?.[1];
      if (!map || /^(?:\/|[a-z][a-z0-9+.-]*:)/i.test(map)) continue;
      if (!fs.existsSync(path.resolve(path.dirname(file), map))) {
        issues.assets.push(`${path.relative(_site, file)}: missing source map ${map}`);
      }
    }
  }

  for (const [area, messages] of Object.entries(issues)) {
    if (!messages.length) add('ok', area, 'no issues found in generated files');
    else add(area === 'html' ? 'error' : 'warn', area,
      `${messages.length} issue(s):\n      ${messages.slice(0, 10).join('\n      ')}${messages.length > 10 ? '\n      …' : ''}`);
  }
}

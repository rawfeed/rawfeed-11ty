# Configuration

Site settings are YAML files in `src/_data/`; `src/_data/state.json` stores section and language switches. YAML is parsed as data by Eleventy and by the RAWFeed CLI.

| File | Purpose |
| --- | --- |
| `site.yaml` | Site URL and base path, title, author, feed paths, permalinks, tags, pixels, pagination |
| `language.yaml` | Default language |
| `state.json` | Available languages and whether blog, pagination, and pixels are published |
| `theme.yaml` | Light/dark theme, colors, typography, width, Sass settings |
| `markdown.yaml` | Markdown alert and heading-anchor options |
| `integrations.yaml` | CSP and Google, analytics, contact form and CAPTCHA settings |
| `screen/*.yaml` | Localized interface text |

`state.json` has `languages`, `blog.published`, `blog.pagination`, and `pixels.published`. Use `lang:add` and `lang:rm` to manage additional languages. Use `blog:enable`, `blog:disable`, `pixels:enable`, and `pixels:disable` to change section publication. These commands update section page front matter as well as state.

Set `url` to the site's origin and `base` to a subpath if the site is hosted below the domain root. `permalinks.posts` and `permalinks.pixels` accept tokens such as `:title`, `:slug`, `:year`, `:month`, and `:day`. Feeds, tag routes, pagination, and the pixel output switch are also configured in `site.yaml`.

Appearance defaults and accent colors are in `theme.yaml`; interface-specific text is in the related `screen` YAML file. Integrations are disabled or empty by default and should be configured before relying on them. The `doctor` command reports configuration problems relevant to deployment.

## Migrate from the earlier rawfeed-11ty theme

This guide describes migrating from the previous Eleventy 0.1.x release. That version used content layouts in `src/_pages/`, `src/_posts/`, and `src/_pixels/`; the current implementation reads `src/pages/`, `src/posts/`, and `src/photos/`.

1. Back up the old site, then move content files while preserving their Markdown and front matter:
   - `src/_posts/` to `src/posts/`.
   - `src/_pixels/` to `src/photos/`.
   - `src/_pages/post/` to `src/pages/blog/post/`.
   - `src/_pages/blog/` to `src/pages/blog/index/`.
   - `src/_pages/pixels/` to `src/pages/pixels/index/`.
   - `src/_pages/base/` to `src/pages/default/page/`.
   - Move any remaining page files from `src/_pages/` to `src/pages/`. Move the old `src/_pages/about.md` body/front matter into `src/index.md` as appropriate. The current home page chooses a view through its `layout` front matter; `home:about` and `home:blog` can switch it.
2. Reconcile page and layout metadata with the current examples. The old configuration generated `/blog/<slug>/` for posts, `/pixels/<slug>/` for pixels, and `/<slug>/` for pages. Current permalink patterns are configurable in `src/_data/site.yaml`; check explicit `permalink` values and internal links after moving content.
3. Replace old `_data/options.yaml` settings with the current files in `src/_data/`: general site values in `site.yaml`; language in `language.yaml` and language list in `state.json`; appearance in `theme.yaml`; Markdown behavior in `markdown.yaml`; integrations in `integrations.yaml`; interface strings in `screen/*.yaml`. The former `url`/`baseurl` become `url`/`base`, and `header` values are represented in `screen/navbar.yaml`.
4. Port custom Liquid layouts and includes from the old `src/_layouts/` and `src/_includes/` into the current component/view/layout structure under `src/_includes/` and `src/_layouts/`. Compare each template with the current implementation; filenames and responsibilities have changed.
5. Move Sass customizations from `src/assets/scss/style.scss` into the current `src/styles/` structure and update the theme's Sass configuration. Review old generated CSS or overrides in `src/assets/css/` separately; do not copy generated CSS over the current theme styles.
6. Replace old npm command usage: use `npm run rawfeed -- create:draft` in place of `create:post`, then publish a draft with `npm run rawfeed -- post:draft`. Replace old `clean:*` invocations with `npm run rawfeed -- clean:cache` or `npm run rawfeed -- clean:all`. The old Sass-specific tasks are handled by the current `build` and `serve` commands. Review custom utilities previously under `tools/scripts/` against the current `scripts/` CLI and modules; do not replace current `scripts/rawfeed.mjs` or project configuration with the old versions.

The previous `.eleventy.js` declared collections from the underscore-prefixed directories and supplied old filters. The current `.eleventy.js` configures YAML data, watches `src/`, uses `src/routes.11ty.js` for generated routes, and writes generated assets/feeds/robots/sitemap after a successful filesystem build. Recheck paths and behavior against current source rather than assuming old collection names or filters remain available.

## Resume item classes

In `src/_data/screen/resume.yaml`, each object in `sidebar.contact.items` and `sidebar.skills.section` accepts an optional `classes` string. The theme adds its space-separated CSS classes to that contact row or skills group. For example, set `classes: 'mb-4'` to add bottom margin. Leave it empty or omit it to use the default styling.

## Resume email links and donation button text

In `src/_data/screen/resume.yaml`, a bare email address in `sidebar.contact.items[].link` is converted to a `mailto:` link. Regular URLs continue to open as external links. In `src/_data/screen/donate.yaml`, set `donate.open_button.text` to customize the label for donation service links. It defaults to `Open` when omitted. The copy button label remains controlled by `donate.copy_button.text`.

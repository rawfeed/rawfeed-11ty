# Development environment and structure

Install Node.js 22.23.4 or newer and npm. Install dependencies with `npm ci`, then run `npm run serve` for the development server on port 4321. Run `npm run build` for a production build.

## Project structure

- `.eleventy.js` configures Eleventy, YAML data parsing, source watching, and post-build generation of assets, feeds, `robots.txt`, and the sitemap.
- `src/` is Eleventy's input directory. `_data/` contains YAML/JSON configuration; `_includes/` contains render components, views, shortcodes, and output helpers; `_layouts/` contains the document layouts.
- `src/routes.11ty.js`, `src/site.mjs`, and `src/lib/` assemble content, routes, localization, rendering, and URLs.
- `src/pages/`, `src/posts/`, `src/drafts/`, and `src/photos/` contain editable pages, posts, drafts, and pixels/photos.
- `src/styles/` contains Sass; `src/scripts/` contains browser-side scripts; `src/assets/` contains static assets.
- `scripts/rawfeed.mjs` defines the local CLI. Supporting logic is in `scripts/lib/`, `scripts/commands/`, and `scripts/agents/`.
- `tests/` contains Node test files.
- `_site/` is generated build output.

The production CLI build uses a temporary directory, minifies the generated site, then copies output files to the destination. The Eleventy configuration sets `src` as input and `_site` as its default output.

## npm scripts

- `npm run rawfeed -- <command>` runs the RAWFeed CLI.
- `npm run serve` starts the development site.
- `npm run build` builds and minifies the production site.
- `npm run preview` serves the existing output.
- `npm run eleventy -- <options>` invokes Eleventy through the CLI.
- `npm test` builds and runs the Node test suite.

Use `npm run rawfeed -- help` for the current command list. Configuration and content conventions are covered in the [documentation index](../README.md).

## GitHub releases

After tests pass on a push to `main`, the release job in `.github/workflows/ci.yml` reads the version from `package.json` and creates a GitHub Release tagged `v<version>` at that commit, with generated release notes. If that release already exists, the job skips it. GitHub automatically provides `.zip` and `.tar.gz` source archives for the release.

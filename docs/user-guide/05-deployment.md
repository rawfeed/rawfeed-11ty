# Deployment

Run `npm run build` from the site directory. The command builds with Eleventy, minifies the result, and writes the production site to `_site/` by default. Pass `--destination <dir>` to choose a different output directory.

Set `url` and `base` in `src/_data/site.yaml` before building. The build generates the configured feed, `robots.txt`, and `sitemap.xml`, along with site assets. Publish the contents of the selected output directory with a static host such as GitHub Pages or another static file server.

Run `npm run rawfeed -- doctor` to check site settings and links. Use `npm run rawfeed -- headers` to generate security-header configuration for supported hosts. Check the generated headers and integration settings against your host before deployment.

`npm run preview` serves the existing `_site/` output locally.

## Static files

Place files and folders that should be copied unchanged into the site's root in `public/`. The RAWFeed build copies them into `_site/` (or the directory selected with `--destination`), preserving subdirectories. For example, `public/CNAME` becomes `_site/CNAME`.

import fs from 'node:fs/promises';
import path from 'node:path';
import YAML from 'yaml';
import { siteConfig } from './src/lib/config/settings.mjs';
import * as assets from './src/_includes/output/assets.mjs';
import * as feeds from './src/_includes/output/feeds.mjs';
import * as robots from './src/_includes/output/robots.mjs';
import * as sitemap from './src/_includes/output/sitemap.mjs';

export default function configure(eleventy) {
  eleventy.addPassthroughCopy({ public: '/' });
  eleventy.addDataExtension('yaml', contents => YAML.parse(contents));
  eleventy.addWatchTarget('src/**/*');
  eleventy.on('eleventy.after', async ({ directories, outputMode, results }) => {
    if (outputMode !== "fs" || process.argv.includes("--dryrun") || !results.length) return;
    const write = async (name, response) => {
      const output = path.resolve(directories.output);
      const target = path.resolve(output, name);
      if (!target.startsWith(output + path.sep)) throw new Error('Invalid output path: ' + name);
      await fs.mkdir(path.dirname(target), { recursive: true });
      await fs.writeFile(target, Buffer.from(await (await response).arrayBuffer()));
    };
    await Promise.all([
      ...assets.getStaticPaths().map(entry => write('assets/' + entry.params.file, assets.GET(entry))),
      ...feeds.getStaticPaths().map(entry => write(entry.params.feed, feeds.GET(entry))),
      write('robots.txt', robots.GET()),
      write('sitemap.xml', sitemap.GET()),
    ]);
  });
  return {
    dir: { input: 'src', output: '_site', data: '_data', includes: '_includes', layouts: '_layouts' },
    pathPrefix: siteConfig.base || '/',
    templateFormats: ['11ty.js'],
  };
}

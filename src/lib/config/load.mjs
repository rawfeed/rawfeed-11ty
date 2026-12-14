import { language, markdownConfig, services, siteConfig, themeConfig } from "./settings.mjs";

import fs from 'node:fs';
import YAML from 'yaml';
import { files } from '../content/files.mjs';

// The default screen data and optional overrides under screen/<language>/.
const data = { screen: {} };
for (const file of files('src/_data/screen').filter(file => file.endsWith('.yaml'))) {
  const keys = file.slice('src/_data/screen/'.length, -'.yaml'.length).split('/');
  const key = keys.pop();
  keys.reduce((object, part) => (object[part] ??= {}), data.screen)[key] =
    YAML.parse(fs.readFileSync(file, 'utf8'));
}
// The settings are handed to the templates in the same shape, so a language can still override
// them in src/_data/screen/<code>/generic.yaml or head.yaml.
const { title, author, seo, feeds } = siteConfig;
const { sass, colors, ...appearance } = themeConfig;
data.generic = {
  title, author, seo, feeds, ...appearance,
  content: markdownConfig,
  layout: { language, colors },
};
data.screen = { ...data.screen, head: { head: services } };

export { data, sass };

import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';

export const DATA = 'src/_data';

export function loadConfig(root = '.') {
  const read = file => fs.readFileSync(path.join(root, DATA, file), 'utf8');
  const state = JSON.parse(read('state.json'));
  return {
    state,
    siteConfig: YAML.parse(read('site.yaml')),
    themeConfig: YAML.parse(read('theme.yaml')),
    markdownConfig: YAML.parse(read('markdown.yaml')),
    services: YAML.parse(read('integrations.yaml')),
    language: { ...YAML.parse(read('language.yaml')), available: state.languages },
  };
}


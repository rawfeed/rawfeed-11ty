import { fab } from '@fortawesome/free-brands-svg-icons';
import { fas } from '@fortawesome/free-solid-svg-icons';

function indexIcons(catalog) {
  const index = new Map();
  // Keep the first matching definition, including aliases, as in the catalog search.
  for (const definition of Object.values(catalog)) {
    for (const name of [definition.iconName, ...definition.icon[2]]) {
      if (typeof name === 'string' && !index.has(name)) index.set(name, definition);
    }
  }
  return index;
}

const icons = new Map([
  ['fa-brands', indexIcons(fab)],
  ['fa-solid', indexIcons(fas)],
]);

export function findSocialIcon(value) {
  if (typeof value !== 'string') return;
  const [family, name, ...extra] = value.trim().split(/\s+/);
  if (!extra.length && /^fa-[a-z0-9-]+$/.test(name)) {
    return icons.get(family)?.get(name.slice(3));
  }
}

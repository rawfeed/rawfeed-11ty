class Markup {
  constructor(value) { this.value = value; }
  toString() { return this.value; }
}

const escape = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);

export const raw = value => new Markup(String(value ?? ''));

function render(value) {
  if (value instanceof Markup) return String(value);
  if (Array.isArray(value)) return value.map(render).join('');
  return value == null || typeof value === 'boolean' ? '' : escape(value);
}

export function html(strings, ...values) {
  return raw(strings.reduce((output, string, index) => output + string + render(values[index]), ''));
}

export function attr(name, value) {
  if (value == null || value === false) return raw('');
  if (value === true) return raw(' ' + name);
  if (name === 'class' && Array.isArray(value)) value = value.flat(Infinity).flatMap(item => {
    if (!item) return [];
    if (typeof item === 'object') return Object.keys(item).filter(key => item[key]);
    return [item];
  }).join(' ');
  if (name === 'style' && typeof value === 'object') {
    value = Object.entries(value).filter(([, item]) => item != null)
      .map(([key, item]) => key + ':' + item).join(';');
  }
  return raw(' ' + name + '="' + escape(value) + '"');
}

export const attrs = values => raw(Object.entries(values ?? {}).map(([key, value]) => String(attr(key, value))).join(''));

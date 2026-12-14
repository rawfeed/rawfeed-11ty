import YAML from 'yaml';

export function parseData(text) {
  const document = YAML.parseDocument(text);
  if (document.errors.length) throw document.errors[0];
  const value = document.toJS({ maxAliasCount: 0 });
  if (!value || Array.isArray(value) || typeof value !== 'object') {
    throw new Error('Expected a YAML mapping');
  }
  return value;
}

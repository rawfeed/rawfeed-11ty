import { isAlias, isMap, isScalar, parseDocument, visit } from "yaml";

const empty = new Map();

// Only compare additions. A missing local branch that existed in the previous
// release represents a local removal. Lists and existing scalar keys are atomic.
function additions(previous, local, incoming, path, adapter) {
  const { entries, add, conflict } = adapter;
  const before = previous === undefined ? empty : entries(previous);
  const next = entries(incoming);
  if (!before || !next) return;

  const present = entries(local);
  for (const [key, value] of next) {
    const location = [...path, key];
    if (!before.has(key)) {
      if (!present) conflict(location);
      if (!present.has(key)) add(local, key, value, location, previous, incoming);
      else if (entries(value)) additions(undefined, present.get(key), value, location, adapter);
    } else if (!present || present.has(key)) {
      additions(before.get(key), present?.get(key), value, location, adapter);
    }
  }
}

function jsonObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? new Map(Object.entries(value))
    : null;
}

function mergeJson(base, local, incoming, report) {
  const document = JSON.parse(local);
  additions(JSON.parse(base), document, JSON.parse(incoming), [], {
    ...report,
    entries: jsonObject,
    add(target, key, value, path) {
      Object.defineProperty(target, key, { value, enumerable: true, configurable: true, writable: true });
      report.keys.push(path.join("."));
    },
  });
  if (report.keys.length === 0) return local;
  const newline = local.includes("\r\n") ? "\r\n" : "\n";
  const indentation = /^[\t ]+(?=")/m.exec(local)?.[0] ?? "  ";
  return (JSON.stringify(document, null, indentation) + (local.endsWith("\n") ? "\n" : ""))
    .replaceAll("\n", newline);
}

function yamlObject(node) {
  if (!isMap(node)) return null;
  return new Map(node.items.map(pair => {
    if (!isScalar(pair.key) || typeof pair.key.value !== "string")
      throw new Error("Cannot compare a YAML mapping with a non-string key");
    return [pair.key.value, pair];
  }));
}

function parseYaml(source) {
  const document = parseDocument(source);
  if (document.errors.length) throw document.errors[0];
  document.toJS();
  return document;
}

function mergeYaml(base, local, incoming, report) {
  const document = parseYaml(local);
  additions(
    { value: parseYaml(base).contents },
    { value: document.contents },
    { value: parseYaml(incoming).contents },
    [],
    {
      ...report,
      entries: pair => yamlObject(pair?.value),
      add(target, _key, value, path, before, next) {
        if ([before, target, next].some(pair => pair?.value?.has("<<"))) report.conflict(path);
        visit(value.value, (_, node) => {
          if (isAlias(node) || node?.anchor) report.conflict(path);
        });
        target.value.items.push(value.clone());
        report.keys.push(path.join("."));
      },
    },
  );
  if (report.keys.length === 0) return local;
  const updated = document.toString({ lineWidth: 0 });
  parseYaml(updated);
  return local.includes("\r\n") ? updated.replaceAll("\n", "\r\n") : updated;
}

export function isConfig(file) {
  return /^src\/_data\/.*\.(?:ya?ml|json)$/i.test(file);
}

export function mergeConfig(file, base, local, incoming) {
  const keys = [];
  const merge = file.endsWith(".json") ? mergeJson : mergeYaml;
  try {
    const text = merge(base, local, incoming, {
      keys,
      conflict(path) {
        throw new Error("Cannot insert " + path.join(".") + " without changing an existing value");
      },
    });
    return { text, keys };
  } catch (error) {
    throw new Error(file + ": " + error.message, { cause: error });
  }
}

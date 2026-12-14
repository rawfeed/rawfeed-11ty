import hljs from "highlight.js";

const escape = (value) =>
  String(value ?? "").replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ],
  );
function highlight(source, language) {
  if (!language || !hljs.getLanguage(language)) return escape(source);
  const classes = {
    keyword: "k",
    built_in: "nb",
    type: "kt",
    literal: "kc",
    number: "m",
    string: "s",
    comment: "c",
    function: "nf",
    title: "nf",
    attr: "na",
    name: "nt",
    tag: "nt",
    variable: "nv",
    meta: "cp",
  };
  return hljs
    .highlight(source, { language, ignoreIllegals: true })
    .value.replace(
      /class="hljs-([a-z_]+)([^"]*)"/g,
      (_, token, extra) => 'class="' + (classes[token] || "n") + extra + '"',
    );
}
export function highlightBlock(code, language, lineNumbers, marked = []) {
  // Blank lines around the block are not code and get no number.
  const lines = code.replace(/^(\s*\n)+|\s+$/g, "").split("\n");
  const body_ = lines
    .map((line, index) =>
      marked.includes(index + 1)
        ? "<mark>" + highlight(line, language) + "</mark>"
        : highlight(line, language),
    )
    .join("\n");
  const numbers = lines.map((_, index) => index + 1).join("\n");
  const body = lineNumbers
    ? '<table class="rouge-table"><tbody><tr><td class="rouge-gutter"><pre class="lineno">' +
      numbers +
      '</pre></td><td class="code"><pre>' +
      body_ +
      "</pre></td></tr></tbody></table>"
    : "<pre><code>" + body_ + "</code></pre>";
  // The block goes through Markdown, where a blank line would end the HTML and turn the rest
  // of the code into text. Written as entities, the line breaks stay inside the block.
  return (
    '<figure class="highlight language-' +
    escape(language) +
    '">' +
    body +
    "</figure>"
  ).replaceAll("\n", "&#10;");
}

export { escape, highlight };

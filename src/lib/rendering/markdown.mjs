import { Marked } from "marked";
import { relative, slug } from "../routing/urls.mjs";
import { escape, highlight } from "./highlight.mjs";

const markdownParser = new Marked({
  renderer: {
    code(token) {
      const language = (token.lang || "").split(/\s+/)[0];
      return (
        '<div class="highlighter-rouge"><div class="highlight"><pre class="highlight"><code class="language-' +
        escape(language || "plaintext") +
        '">' +
        highlight(token.text, language) +
        "</code></pre></div></div>\n"
      );
    },
    link(token) {
      return (
        '<a href="' +
        escape(relative(token.href)) +
        '"' +
        (token.title ? ' title="' + escape(token.title) + '"' : "") +
        ">" +
        this.parser.parseInline(token.tokens) +
        "</a>"
      );
    },
    image(token) {
      return (
        '<img src="' +
        escape(relative(token.href)) +
        '" alt="' +
        escape(token.text) +
        '"' +
        (token.title ? ' title="' + escape(token.title) + '"' : "") +
        ">"
      );
    },
    blockquote(token) {
      const alert = /^\[!(NOTE|TIP|IMPORTANT|WARNING|CAUTION)\][ \t]*\n/i.exec(
        token.text,
      );
      if (!alert || data.generic.content?.github_alerts !== true)
        return (
          "<blockquote>\n" + this.parser.parse(token.tokens) + "</blockquote>\n"
        );
      const kind = alert[1].toLowerCase();
      const color = {
        note: "info",
        tip: "success",
        important: "primary",
        warning: "warning",
        caution: "danger",
      }[kind];
      return (
        '<div class="alert alert-' +
        color +
        " markdown-alert markdown-alert-" +
        kind +
        '" role="note">' +
        '<p class="markdown-alert-title">' +
        kind[0].toUpperCase() +
        kind.slice(1) +
        "</p>" +
        markdown(token.text.slice(alert[0].length)) +
        "</div>\n"
      );
    },
    heading(token) {
      const id = slug(token.text.replace(/<[^>]*>/g, ""));
      return (
        "<h" +
        token.depth +
        ' id="' +
        escape(id) +
        '">' +
        this.parser.parseInline(token.tokens) +
        "</h" +
        token.depth +
        ">\n"
      );
    },
    paragraph(token) {
      return (
        "<p>" +
        this.parser.parseInline(token.tokens) +
        "</p>\n"
      );
    },
  },
});
// marked has no kramdown attribute syntax. A link followed by {:target="_blank"}
// (escaped or not, with or without the backslash kramdown users write) opens in a new tab.
const KRAMDOWN_TARGET =
  /(<a\b[^>]*?)>((?:(?!<\/a>)[\s\S])*)<\/a>\{:\s*target=(?:"|&quot;)\\?_blank(?:"|&quot;)\}/g;
const markdown = (value) =>
  markdownParser
    .parse(String(value ?? ""))
    .replace(KRAMDOWN_TARGET, '$1 target="_blank" rel="noopener noreferrer">$2</a>');

export { markdown };

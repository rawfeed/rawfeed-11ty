import { Liquid } from "liquidjs";
import { data } from "../config/load.mjs";
import { localizedDate } from "../i18n/dates.mjs";
import { absolute, relative, slug } from "../routing/urls.mjs";
import { escape, highlightBlock } from "./highlight.mjs";
import { markdown } from "./markdown.mjs";
import { video } from "./video.mjs";

// Liquid is used by the content only (posts and pages with {% include markdown/... %} and
// {% highlight %}), the scripts in src/scripts and the feeds. Pages are Eleventy templates.
export function createLiquidEngine({ tagUrl, readingTime }) {
  const engine = new Liquid({
    root: "src/_includes",
    dynamicPartials: false,
    jekyllInclude: true,
  });
  for (const [name, filter] of Object.entries({
    tag_url: (name, lang) => tagUrl(name, lang),
    video: (url) => video(url, data.screen.head?.head?.csp?.["frame-src"] || []),
    relative_url: relative,
    absolute_url: absolute,
    markdownify: markdown,
    slugify: slug,
    jsonify: (value) => JSON.stringify(value) ?? "null",
    xml_escape: escape,
    normalize_whitespace: (value) =>
      String(value ?? "")
        .replace(/\s+/g, " ")
        .trim(),
    date_to_xmlschema: (value) => new Date(value).toISOString(),
    reading_time: function (value) {
      return readingTime(value, this.context.getSync(["page", "lang_code"]));
    },
    with_class: (value, className) =>
      String(value ?? "").trim()
        ? '<span class="' + escape(className) + '">' + value + "</span>"
        : value,
    group_by: (items, key) =>
      Object.entries(Object.groupBy(items || [], (item) => item[key])).map(
        ([name, items]) => ({ name, items, size: items.length }),
      ),
    group_by_exp: function (items, name, expression) {
      const evaluate = engine.parse("{{ " + expression + " }}");
      const grouped = Object.groupBy(items || [], (item) =>
        engine.renderSync(evaluate, { [name]: item }),
      );
      return Object.entries(grouped).map(([name, items]) => ({
        name,
        items,
        size: items.length,
      }));
    },
    push: (items, value) => [...(items || []), value],
  }))
    engine.registerFilter(name, filter);
  engine.registerTag("datelang", {
    parse(token) {
      const named = token.args.match(/format:(?:"([^"]+)"|'([^']+)'|(\S+))/);
      this.format = named && (named[1] || named[2] || named[3]);
      this.expression =
        token.args
          .replace(named?.[0] || /$^/, "")
          .trim()
          .replace(/^date:/, "") || "page.date";
    },
    *render(context) {
      const value = yield this.liquid.evalValue(this.expression, context);
      return localizedDate(value, context.getSync(["page", "lang_code"]), this.format);
    },
  });
  engine.registerTag("highlight", {
    parse(token, tokens) {
      this.language = token.args.split(" ")[0];
      this.lineNumbers = /\blinenos\b/.test(token.args);
      this.markedLines =
        token.args
          .match(/mark_lines="([^"]+)"/)?.[1]
          .split(/\s+/)
          .map(Number) || [];
      this.code = "";
      while (tokens.length) {
        const next = tokens.shift();
        if (next.name === "endhighlight") return;
        this.code += next.getText();
      }
      throw new Error("Missing endhighlight");
    },
    render() {
      return highlightBlock(this.code, this.language, this.lineNumbers, this.markedLines);
    },
  });
  return engine;
}

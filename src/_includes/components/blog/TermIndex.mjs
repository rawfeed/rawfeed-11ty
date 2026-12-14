
import { html, attr } from "../../../lib/rendering/html.mjs";

export default function TermIndex(props) {
  // The index at the top of the tags, categories and archive pages: each term and its number of posts.
  // variant "chips" (tags): each term is a "#name | count" tag.
  // variant "tree" (categories): each term is a directory hanging from a line, "name/ ····· count".
  // Without a variant (archive years): plain links.
  const { items, label, variant } = props;
  return html`
<ul${attr("class", ['term-index', variant && `term-index--${variant}`])}${attr("aria-label", label)}>
  ${items.map(item => (
    html`<li class="term-index__item">
      ${variant === 'chips' ? (
        html`<a class="term-index__link"${attr("href", item.href)}><span class="term-index__hash" aria-hidden="true">#</span><span class="term-index__name">${item.name}</span><small>${item.count}</small></a>`
      ) : variant === 'tree' ? (
        html`<a class="term-index__link"${attr("href", item.href)}><span class="term-index__name">${item.name}<span aria-hidden="true">/</span></span><span class="term-index__leader" aria-hidden="true"></span><small>${item.count}</small></a>`
      ) : html`
        <a class="term-index__link"${attr("href", item.href)}>${item.name}</a>${' '}<small>(${item.count})</small>
      `}
    </li>`
  ))}
</ul>
`;
}


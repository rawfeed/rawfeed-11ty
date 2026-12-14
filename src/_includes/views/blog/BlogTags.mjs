import TermIndex from '../../components/blog/TermIndex.mjs';
import { site, slug, tagUrl } from '../../../site.mjs';
import { boxClasses, compare, or, view } from '../../../view.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function BlogTags(props) {
  const { page } = props;
  const v = view(page);
  const entries = v.multilang
    ? v.i18n.tags[v.lang]
    : Object.entries(site.tags).sort(([a], [b]) => compare(a, b));
  const items = entries.map(([name, posts]) => ({ name, href: tagUrl(slug(name), v.lang), count: posts.length }));
  const title = or(v.blog.tags.title, 'tags');
  return html`
<div${attr("class", ['container', 'tags', ...boxClasses(v.settings)])}>
  ${page.description && (
    html`<div class="row">
      <div class="tags__description"><span>» </span>${' '}${page.description}</div>
    </div>`
  )}

  <div class="row">
    <h1 class="tags__title">[ ${raw(title)} ]</h1>
    ${TermIndex({ "items": items, "label": title, "variant": "chips" })}
  </div>
</div>
`;
}


import { relative, site } from '../../../site.mjs';
import { compare, or, view } from '../../../view.mjs';
import { html, attr, attrs } from "../../../lib/rendering/html.mjs";

export default function Subnav(props) {
  // Links under the weblog title: search, tags, archive pages and feed.

  const { page } = props;
  const v = view(page);
  const menu = v.navbar.menu.blog;
  const onTags = page.url === v.tagsPath || page.url === v.tagsPath + 'index.html' || page.layout === 'blog/posts_by_tag';
  // A category page is under its index page.
  const current = item => page.url === item.url || (page.layout === 'blog/posts_by_category' && page.url.startsWith(item.url));
  const extra = site.pages
    .filter(item => item.layout === 'blog/archive')
    .sort((a, b) => compare(a.order, b.order))
    .filter(item => (!v.multilang || item.lang_code === v.lang) && item.published !== false && item.in_menu);
  const search = page.layout === 'blog/index' ? { 'aria-controls': 'blog-search', 'aria-expanded': 'false' } : {};
  return html`
<nav class="subnav"${attr("aria-label", or(menu.title, 'weblog'))}>
  ${v.blog.search.enable && html`<a id="blog-search__btn"${attr("href", v.searchUrl)}${attrs(search)}>${or(menu.search.title, 'search')}</a>`}
  <a${attr("href", v.tagsUrl)}${attr("class", onTags ? 'menu-active' : undefined)}${attr("aria-current", onTags ? 'page' : undefined)}>${or(menu.tags.title, 'tags')}</a>
  ${extra.map(item => (
    html`<a${attr("class", current(item) ? 'menu-active' : undefined)}${attr("href", relative(item.url))}${attr("aria-current", current(item) ? 'page' : undefined)}>${String(item.title ?? '').toLowerCase()}</a>`
  ))}
  <a${attr("href", v.feedUrl)} target="_blank" rel="noopener">${or(menu.feed.title, 'feed')}</a>
</nav>
`;
}


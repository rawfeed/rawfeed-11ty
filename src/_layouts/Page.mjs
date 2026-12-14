import { localizedDate, site } from '../site.mjs';
import { isoDate, or } from '../view.mjs';
import { html, raw, attr } from "../lib/rendering/html.mjs";

export default function Page(props) {
  const { page } = props;
  const screen = site.rawfeed_i18n.screen[page.lang_code] || site.data.screen;
  const generic = site.rawfeed_i18n.generic[page.lang_code] || site.data.generic;
  const settings = generic.default;
  return html`
<div id="page"${attr("class", ['page', { background_focus: settings.background_focus, rounding: settings.rounding }])}>
  ${page.date && html`<div class="row">
    <header>
      <div class="post-meta">
        <div class="post-meta__item">
          <span class="post-meta__label">${raw(or(screen.blog.blog.post.date_label, 'published on'))}</span>
          <time class="post-meta__value dt-published"${attr("datetime", isoDate(page.date))} itemprop="datePublished">${localizedDate(page.date, page.lang_code)}</time>
        </div>
      </div>
    </header>
  </div>`}
  <div class="row"><div class="page-content markdown-content">${props.children?.()}</div></div>
  ${page.update_date && html`<div class="row page-modified">
    <footer class="post-footer">
      <div class="post-meta">
        <div class="post-meta__item">
          <span class="post-meta__label">${or(screen.page.page.updated_on, 'Page updated on')}</span>
          <time class="post-meta__value dt-modified"${attr("datetime", isoDate(page.update_date))} itemprop="dateModified">${localizedDate(page.update_date, page.lang_code)}</time>
        </div>
      </div>
    </footer>
  </div>`}
</div>
`;
}


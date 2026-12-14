import { localizedDate } from '../../../site.mjs';
import { relative } from '../../../site.mjs';
import { boxClasses, isoDate, view } from '../../../view.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function PixelPost(props) {
  const { page, content } = props;
  const v = view(page);
  const image = page.image;
  return html`
<article${attr("class", ['pixel', ...boxClasses(v.settings)])}${attr("itemscope", true)} itemtype="http://schema.org/BlogPosting">
  <div class="row">

    <header class="pixel-header">
      <h1 class="pixel-title p-name" itemprop="name headline">» ${page.title}</h1>

      <div class="row pixel-meta">
        <div class="col-sm d-flex justify-content-start">
          <time class="dt-published"${attr("datetime", isoDate(page.date))} itemprop="datePublished">${localizedDate(page.date, page.lang_code)}</time>
        </div>
      </div>

      ${image?.path && (
        html`<div class="pixel-image">
          <figure${attr("style", image.width ? { '--pixel-image-width': image.width } : undefined)}>
            <img${attr("src", relative(image.path))}${attr("alt", page.title)} decoding="async" fetchpriority="high">
            ${image.caption && html`<figcaption>${image.caption}</figcaption>`}
          </figure>
        </div>`
      )}

    </header>

    <div class="e-content pixel-content markdown-content" itemprop="articleBody">${raw(content)}</div>
  </div>
</article>
`;
}


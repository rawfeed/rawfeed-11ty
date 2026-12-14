import { localizedDate, markdown, relative, site } from '../../../site.mjs';
import { boxClasses, or, stripHtml, truncate, view } from '../../../view.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function PixelsIndex(props) {
  const { page } = props;
  const v = view(page);
  const { pixelsData, settings } = v;
  const items = v.multilang ? site.pixels.filter(item => item.lang_code === v.lang) : site.pixels;
  return html`
<section${attr("class", ['pixels', ...boxClasses(settings)])}${attr("style", pixelsData.layout?.width ? `max-width: ${pixelsData.layout.width}px` : undefined)}>
  ${page.description && (
    html`<div class="pixels-description">
      <span>» </span>
      ${raw(markdown(page.description))}
    </div>`
  )}

  ${pixelsData.title && html`<h1 class="pixels-title">[ ${raw(or(pixelsData.title, 'pixels'))}:  ${items.length} ]</h1>`}

  <div class="pixels-grid">
    ${items.map((item, index) => item.image?.path && (
      html`<a${attr("href", relative(item.url))}>
        <div${attr("class", ['pixels-item', settings.rounding && 'rounding'])}>
          <div class="pixels-overlay-card">
            <img${attr("src", relative(item.image.path))}${attr("alt", item.title)} decoding="async"${attr("loading", index >= 6 ? 'lazy' : undefined)}>
            <div class="overlay">
              <div class="text-center overlay-content">
                <small class="date">${localizedDate(item.date, page.lang_code)}</small>
                <p class="mb-0 desc">${raw(truncate(stripHtml(item.content), 50))}</p>
              </div>
            </div>
          </div>
        </div>
      </a>`
    ))}
  </div>
</section>
`;
}


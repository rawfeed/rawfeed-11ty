import Footer from '../components/common/Footer.mjs';
import Head from '../components/common/Head.mjs';
import { relative, site } from '../../site.mjs';
import { or, view } from '../../view.mjs';
import { html, raw, attr } from "../../lib/rendering/html.mjs";

export default function Pub(props) {
  // Listing of a folder of pub/. A whole document: it has no navbar.

  const { page } = props;
  const v = view(page);
  const screen = site.rawfeed_i18n.screen[page.lang_code] || site.data.screen;
  const two = number => String(number).padStart(2, '0');
  const date = value => {
    const d = new Date(value);
    return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())} ${two(d.getHours())}:${two(d.getMinutes())}`;
  };
  return html`<!doctype html>
<html id="top"${attr("lang", v.htmlLang)} data-theme="light">
  ${Head({ "page": page })}
  <body${attr("style", { '--site-font': v.settings.font?.style || undefined })}>
    <div class="container-fluid">
      <div class="row">
        <main class="col-sm pub">
          <h1 class="pub-path">${raw(or(v.pub.path?.title, 'Index of'))}${' '}${or(page.permalink, '/')}</h1>
          <hr>
          ${page.directory_contents.map(item => (
            html`<div class="row pub-line">
              <div class="col-sm"><a${attr("href", relative(item.url))}>${item.name}${item.type === 'directory' && '/'}</a></div>
              <div class="col-sm">${item.date && html`<span class="date">${date(item.date)}</span>`}</div>
              <div class="col-sm">${item.type === 'file' && html`<span class="size">${Math.round(item.size / 1024 * 100) / 100} KB</span>`}</div>
            </div>`
          ))}
          <hr>
        </main>
      </div>
    </div>
    ${Footer({ "screen": screen })}
  </body>
</html>
`;
}


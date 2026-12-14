import Footer from './Footer.mjs';
import Head from './Head.mjs';
import { markdown, relative, site } from '../../../site.mjs';
import { view } from '../../../view.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function Maintenance(props) {
  const { page } = props;
  const v = view(page);
  const { maintenance, settings } = v;
  const font = settings.font || {};
  const screen = site.rawfeed_i18n.screen[page.lang_code] || site.data.screen;
  return html`<!doctype html>
<html${attr("lang", v.htmlLang)} data-theme="light">
  ${Head({ "page": page })}
  <body>
    <div class="mt-4 maintenance"${attr("style", { '--maintenance-font': font.style || undefined, '--maintenance-size': font.size || undefined, '--maintenance-spacing': font.spacing || undefined })}>
      <div class="container">
        ${maintenance.gif !== '' && (
          html`<div class="row">
            <div class="col-sm text-center">
              <img class="maintenance-gif"${attr("src", relative(maintenance.gif))} decoding="async" alt="under maintenance">
            </div>
          </div>`
        )}
        <div class="row mt-5 text-center">
          <h1 class="maintenance-title">[ ${raw(maintenance.title)} ]</h1>
        </div>
        <div class="row text-center">
          <h3 class="maintenance-subtitle">${raw(markdown(maintenance.subtitle))}</h3>
        </div>
      </div>
    </div>
    ${Footer({ "screen": screen })}
  </body>
</html>
`;
}


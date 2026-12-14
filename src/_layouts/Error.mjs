import { markdown, site } from '../site.mjs';
import { html, raw, attr } from "../lib/rendering/html.mjs";

export default function Error(props) {
  const { page } = props;
  const screen = site.rawfeed_i18n.screen[page.lang_code] || site.data.screen;
  const { image, title, message } = screen.page.page.error;
  return html`
<div class="container error">
  <div class="row">
    <div class="col-sm text-center">
      ${image && html`<img class="error-image"${attr("src", image)} decoding="async" alt="error 404">`}
      <h1 class="error-title">${title}</h1>
      <h2 class="error-description">${raw(markdown(message))}</h2>
    </div>
  </div>
</div>
`;
}


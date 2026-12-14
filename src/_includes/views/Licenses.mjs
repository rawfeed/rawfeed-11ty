import { boxClasses, view } from '../../view.mjs';
import { html, raw, attr } from "../../lib/rendering/html.mjs";

export default function Licenses(props) {
  const { page, content } = props;
  const title = String(page.title ?? '');
  return html`
<div${attr("class", ['licenses', ...boxClasses(view(page).settings)])}>
  <h1 class="licenses-title">${raw(title.slice(0, 1).toUpperCase() + title.slice(1))}</h1>
  <div class="licenses-content markdown-content">${raw(content)}</div>
</div>
`;
}


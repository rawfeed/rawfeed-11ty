import { relative } from '../../site.mjs';
import { or, view } from '../../view.mjs';
import { html, attr } from "../../lib/rendering/html.mjs";

export default function LangSwitch(props) {
  // Language selector, only with two or more languages. Each one links to the translation of the
  // current page; without one, a post goes to that language's blog and any other page to its home.

  const { page } = props;
  const v = view(page);
  const label = or(v.navbar.language?.label, 'Language');
  const target = code => {
    if (page.translations?.[code]) return page.translations[code];
    const paths = v.i18n.paths[code];
    return page.layout === 'blog/post' ? or(paths.blog, paths.home) : paths.home;
  };
  return html`
<nav class="lang-switch"${attr("aria-label", label)}>
  <details>
    <summary class="text-link"${attr("aria-label", `${label}: ${v.langInfo.label}`)}>[ ${v.langInfo.code.toUpperCase()} ]</summary>
    <ul class="lang-switch__list">
      ${v.langList.map(item => (
        html`<li>${item.code === v.lang
          ? html`<span class="lang-switch__current"${attr("lang", item.bcp47)} aria-current="true">${item.label}</span>`
          : html`<a${attr("href", relative(target(item.code)))}${attr("lang", item.bcp47)}${attr("hreflang", item.bcp47)}>${item.label}</a>`}</li>`
      ))}
    </ul>
  </details>
</nav>
`;
}


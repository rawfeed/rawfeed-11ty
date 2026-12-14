import SocialIcons from '../social/SocialIcons.mjs';
import { markdown, relative, site } from '../../../site.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function Footer(props) {
  const { screen } = props;
  const { footer } = screen.footer;
  const { copyright, licenses, top_button: topButton } = footer;
  return html`
${raw("<!-- Rawfeed attribution · CC BY 4.0 -->")}
${topButton?.enable && (
  html`<a id="top-link" href="#top" class="top-link" aria-label="back to top">${raw(topButton.icon)}</a>`
)}
<footer class="footer">
  <div class="wrap">
    ${SocialIcons({ "socials": screen.socials?.socials, "position": "footer" })}
    <div class="footer-wrapper">
      ${copyright && (
        html`<div class="footer-copyright">
          © ${copyright.title || 'rawfeed'} ${copyright.since && `${copyright.since}–`}${site.time.getFullYear()}
          ${copyright.message && html`${raw(` · ${copyright.message}`)}`}
          ${licenses?.page_url && html` · <a${attr("href", relative(licenses.page_url))}>${licenses.title}</a>`}
        </div>`
      )}
      <div class="footer-made-by">
        Using the <a href="https://rawfeed.github.io/rawfeed-jekyll" target="_blank" rel="noopener noreferrer">rawfeed</a>
        theme for <a href="https://www.11ty.dev/" target="_blank" rel="noopener noreferrer">Eleventy</a>.
      </div>
    </div>
    ${footer.message && html`<div class="footer-message">${raw(markdown(footer.message))}</div>`}
  </div>
</footer>
`;
}


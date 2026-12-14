import { findSocialIcon } from '../../../lib/config/social-icons.mjs';
import { html, attr } from "../../../lib/rendering/html.mjs";

export default function SocialIcons(props) {
  const { socials, position } = props;
  const configured = socials?.icons?.position;
  const selected = ['navbar', 'footer', 'home'].includes(configured) ? configured : 'navbar';
  const links = [];
  
  if (socials?.enable && socials.icons?.enable && selected === position) {
    for (const item of socials.links || []) {
      if (!item.icon || (typeof item.icon === 'string' && !item.icon.trim())) continue;
      const icon = findSocialIcon(item.icon);
      if (!icon) {
        console.warn(`Unknown social icon "${item.icon}" for "${item.title}"`);
        continue;
      }
      links.push({ ...item, definition: icon.icon });
    }
  }
  return html`
${links.length > 0 && (
  html`<div${attr("class", `social-icons social-icons--${position}`)}>
    ${links.map(({ title, url, definition: [width, height, , , paths] }) => (
      html`<a${attr("href", url)}${attr("title", title)}${attr("aria-label", title)} target="_blank" rel="noopener noreferrer">
        <svg${attr("viewBox", `0 0 ${width} ${height}`)} fill="currentColor" aria-hidden="true" focusable="false">
          ${[paths].flat().map(path => html`<path${attr("d", path)}></path>`)}
        </svg>
      </a>`
    ))}
  </div>`
)}
`;
}


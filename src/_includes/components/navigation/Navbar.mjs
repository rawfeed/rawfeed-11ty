import SocialIcons from '../social/SocialIcons.mjs';
import LangSwitch from '../LangSwitch.mjs';
import { relative, site } from '../../../site.mjs';
import { compare, or, view } from '../../../view.mjs';
import { html, raw, attr, attrs } from "../../../lib/rendering/html.mjs";

export default function Navbar(props) {
  const { page } = props;
  const v = view(page);
  const { navbar, settings, siteTitle, themeName } = v;
  
  const index = site.pages.find(item => item.url === v.homePath);
  const blogHome = index?.layout === 'blog/index' || index?.layout === 'blog';
  const weblogTitle = String(or(navbar.menu.blog.title, 'weblog')).replace('/', '').replace('ls ', '');
  
  // The path shown beside [ /home ], cut after 70 characters.
  const directory = String(page.url ?? '').replace(v.homePath, '').replaceAll('index.html', '');
  const location = page.url === v.homePath || page.url === v.homePath + 'index.html'
    ? '~'
    : page.layout === 'blog/index'
      ? '~/' + weblogTitle
      : '~/' + (directory.length > 70 ? directory.slice(0, 70) + '...' : directory);
  
  const avatar = navbar.avatar;
  const images = [avatar.image.front.light, avatar.image.front.dark, avatar.image.back];
  const assets = site.static_files.map(file => file.path);
  const hasAvatar = images.every(image => assets.includes(image));
  const mark = avatar.mark ?? '';
  const hexagon = avatar.shape === 'hexagon';
  const imageClass = ['avatar-img', settings.rounding && !hexagon && 'rounding', hexagon && 'avatar-hexagon'];
  const button = avatar.open
    ? { role: 'button', tabindex: '0', 'aria-haspopup': 'dialog', 'aria-label': or(avatar.label, 'Open the avatar picture') }
    : {};
  const faces = [['light', 'avatarImgLight', images[0]], ['dark', 'avatarImgDark', images[1]]];
  const title = or(navbar.title, themeName);
  
  const menuPages = [...site.pages]
    .sort((a, b) => compare(a.order, b.order))
    .filter(item => (!v.multilang || item.lang_code === v.lang)
      && item.path?.startsWith('src/pages/') && item.published !== false && item.in_menu
      && !item.url.includes('/tags/') && !item.url.includes('404.html') && !item.layout?.includes('blog/'));
  const hasPub = assets.some(path => path.includes('/pub/'));
  return html`
${hexagon && (
  html`<svg width="0" height="0" aria-hidden="true" class="position-absolute">
    <defs>
      <clipPath id="avatar-hexagon-clip" clipPathUnits="objectBoundingBox">
        <path d="M .43 .017 Q .5 -.017 .57 .017 L .936 .21 Q 1 .245 1 .307 V .693 Q 1 .755 .936 .79 L .57 .983 Q .5 1.017 .43 .983 L .064 .79 Q 0 .755 0 .693 V .307 Q 0 .245 .064 .21 Z"></path>
      </clipPath>
    </defs>
  </svg>`
)}
${raw("<!-- modal avatar -->")}
<div class="modal fade" id="avatarModal" tabindex="-1"${attr("aria-label", or(avatar.modal_label, 'Avatar'))} aria-hidden="true">
  <div class="modal-dialog modal-dialog-centered">
    <div class="modal-content bg-transparent border-0 shadow-none">
      <div class="modal-body d-flex justify-content-center">
        <img id="modalAvatar" decoding="async"${attr("class", imageClass)} src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="">
      </div>
    </div>
  </div>
</div>
${raw("<!-- modal avatar -->")}

<header class="navigation wrap"${attr("style", navbar.width ? `--wrap-width: ${navbar.width}px` : undefined)}>
  <div class="topline">
    <span>${'[ '}<a${attr("href", v.homeUrl)}>${or(navbar.menu.home.title, '/home')}</a>${` ] ${location}`}</span>
    <div class="preferences">
      ${v.multilang && html`
        ${LangSwitch({ "page": page })}
        <span aria-hidden="true">·</span>
      `}
      <button type="button" id="toggle-theme" class="theme-toggle text-link"${attr("aria-label", or(navbar.theme_toggle, 'Toggle light/dark theme'))} aria-pressed="false"><span class="theme-target-dark">[ ${or(navbar.theme_dark, 'dark')} ]</span><span class="theme-target-light">[ ${or(navbar.theme_light, 'light')} ]</span></button>
    </div>
  </div>
  <div class="masthead">
    ${hasAvatar ? (
      html`<div${attr("class", ['avatar-wrapper', 'site-mark', mark !== '' && 'site-mark--text', hexagon && 'site-mark--hexagon'])}>
        ${faces.map(([theme, id, image]) => (
          html`<div${attr("class", ['avatar-flipper', `${theme}-theme`, avatar.open && 'avatar-flipper__open-true', avatar.flip && 'can-flip'])}${attrs(button)}>
            <div class="avatar-card">
              <div class="avatar-front">
                ${mark !== '' && html`<span class="avatar-mark" aria-hidden="true">${mark}</span>`}
                <img${attr("id", id)} decoding="async"${attr("class", imageClass)}${attr("src", relative(image))}${attr("alt", siteTitle)}>
              </div>
              <div class="avatar-back">
                <img${attr("class", imageClass)}${attr("src", relative(images[2]))} loading="lazy" decoding="async" alt="">
              </div>
            </div>
          </div>`
        ))}
      </div>`
    ) : html`<span${attr("class", ['site-mark', hexagon && 'site-mark--hexagon'])} aria-hidden="true">${mark !== '' ? mark : '{~}'}</span>`}
    <div>
      ${page.url === v.homePath && page.layout !== 'blog/index'
        ? html`<h1 class="title">${title}</h1>`
        : html`<div class="title">${title}</div>`}
      <p class="description">${or(navbar.description, 'A static site built with Eleventy')}</p>
    </div>
    ${SocialIcons({ "socials": v.socials, "position": "navbar" })}
  </div>

  <nav class="menu" role="navigation"${attr("aria-label", or(navbar.menu.label, 'Main menu'))}>
    <span class="menu-prefix">${or(navbar.menu.title, 'menu')} »</span>
    ${(site.published.posts || blogHome) && (
      html`<span class="menu-wrap-link"><a${attr("class", v.isWeblog ? 'menu-active' : undefined)}${attr("href", blogHome ? v.homeUrl : v.blogUrl)}${attr("aria-current", page.layout === 'blog/index' ? 'page' : undefined)}>${weblogTitle}</a></span>`
    )}
    ${site.published.pixels && (
      html`<span class="menu-wrap-link"><a${attr("class", page.url?.includes(v.pixelsPath) ? 'menu-active' : undefined)}${attr("href", v.pixelsUrl)}${attr("aria-current", page.url === v.pixelsPath ? 'page' : undefined)}>${or(navbar.menu.pixels.title, 'pixels')}</a></span>`
    )}
    ${menuPages.map(item => (
      html`<span class="menu-wrap-link"><a${attr("class", page.url === item.url ? 'menu-active' : undefined)}${attr("href", relative(item.url))}${attr("aria-current", page.url === item.url ? 'page' : undefined)}>${String(item.title ?? '').toLowerCase()}</a></span>`
    ))}
    ${hasPub && html`<span class="menu-wrap-link"><a${attr("href", relative('/pub/'))} target="_blank" rel="noopener noreferrer">${or(navbar.menu.pub.title, 'pub')}</a></span>`}
  </nav>
</header>
`;
}


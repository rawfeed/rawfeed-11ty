import Footer from '../_includes/components/common/Footer.mjs';
import Head from '../_includes/components/common/Head.mjs';
import Navbar from '../_includes/components/navigation/Navbar.mjs';
import SearchPanel from '../_includes/components/blog/SearchPanel.mjs';
import SocialIcons from '../_includes/components/social/SocialIcons.mjs';
import Subnav from '../_includes/components/navigation/Subnav.mjs';
import { liquid, markdown, relative, site } from '../site.mjs';
import { attr } from "../lib/rendering/html.mjs";

import fs from "node:fs";

export default function Default({ page, content }) {
  // Inspect the rendered components as well as Markdown (e.g. the contact guide).
  const i18n = site.rawfeed_i18n;
  const code = page.lang_code || i18n.default;
  const screen = i18n.screen[code] || site.data.screen;
  const generic = i18n.generic[code] || site.data.generic;
  const { navbar } = screen.navbar;
  const { blog } = screen.blog;
  const blogPath = i18n.paths[code]?.blog || '/blog/';
  const isWeblog = page.layout?.includes('blog/') || page.url?.includes(blogPath);
  const weblog = site.pages.find(item => item.url === blogPath);
  const width = page.layout === 'pixels/index' ? navbar.width : generic.default.width;
  const title = (navbar.menu.blog.title || 'weblog').replace('/', '').replace('ls ', '');
  const jsPath = code !== i18n.default ? `/assets/js/${code}/` : '/assets/js/';
  const font = generic.default.font || {};
  // theme.default: "auto" (system preference), "light" or "dark". Anything else counts as "auto".
  const themeDefault = ['light', 'dark'].includes(generic.theme?.default) ? generic.theme.default : 'auto';
  const bodyStyle = {
    '--site-font': font.style,
    '--site-font-size': font.size,
    'letter-spacing': font.spacing,
    'user-select': generic.default.user_select,
  };
  const scripts = [
    ['/assets/vendors/bootstrap-5.2.3/js/bootstrap.bundle.min.js', false],
    ['/assets/js/default.js', false],
  ];
  if (isWeblog) {
    if (blog.search?.enable) scripts.push(['/assets/vendors/fuse.min.js', true], [jsPath + 'search.js', true]);
    if (blog.tags?.per_page > 0) scripts.push(['/assets/js/tag_pages.js', true]);
    scripts.push(['/assets/js/blog.js', true]);
  }
  for (const [marker, url] of [
    ['id="terminal"', jsPath + 'home.js'],
    ['id="contactForm"', jsPath + 'contact.js'],
    ['id="donation"', jsPath + 'donate.js'],
    ['details-start', '/assets/js/details.js'],
    ['tabs-start', '/assets/js/tabs.js'],
    ['id="chart-', '/assets/js/charts.js'],
  ]) {
    if (content.includes(marker)) scripts.push([url, true]);
  }
  if (page.toc?.enable) scripts.push(['/assets/js/toc.js', false]);

  return liquid(fs.readFileSync('src/_layouts/default.liquid', 'utf8'), page, content, {
    head: String(Head({ page })),
    navbar: String(Navbar({ page })),
    footer: String(Footer({ screen })),
    lang: i18n.langs.find(item => item.code === code)?.bcp47 || site.rawfeed_lang.bcp47,
    themeDefault,
    toc: String(attr("data-toc-title", page.toc?.enable ? screen.page?.page?.toc?.title : undefined)),
    terminalEnabled: String(site.data.screen.home.home.terminal.enable || false),
    copyLabel: blog.copy_code || 'Copy code',
    anchors: String(attr("data-heading-anchors", generic.content?.heading_anchors === true ? blog.anchor_label || 'Link to this section' : undefined)),
    bodyStyle: String(attr('style', bodyStyle)),
    wrapStyle: String(attr('style', width ? { '--wrap-width': `${width}px` } : undefined)),
    skipLink: navbar.skip_link || 'Skip to content',
    isWeblog,
    isIndex: page.layout === 'blog/index',
    weblogTitle: title,
    weblogDescription: weblog?.description ? markdown(weblog.description) : '',
    subnav: isWeblog ? String(Subnav({ page })) : '',
    searchPanel: page.layout === 'blog/index' ? String(SearchPanel({ page })) : '',
    socialIcons: page.url === (i18n.paths[code]?.home || '/')
      ? String(SocialIcons({ socials: screen.socials?.socials, position: 'home' })) : '',
    scripts: scripts.map(([url, defer]) => ({ url: relative(url), defer })),
  });
}

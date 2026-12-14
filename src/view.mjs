// What every component needs to render a page: language, paths, screen texts and settings.
import { relative, site } from './site.mjs';

// The settings were written for templates where only a missing value or `false` is "off":
// an empty string or 0 still counts as set.
export const has = value => value !== undefined && value !== null && value !== false;
// `fallback` for a missing, false or empty value.
export const or = (value, fallback) =>
  !has(value) || value === '' || (Array.isArray(value) && !value.length) ? fallback : value;
export const isBlank = value => String(or(value, '')).trim() === '';
export const production = () => process.env.NODE_ENV !== "development";

export const compare = (a, b) => {
  if (a === undefined || a === null) return b === undefined || b === null ? 0 : 1;
  if (b === undefined || b === null) return -1;
  return a < b ? -1 : a > b ? 1 : 0;
};
export function stripHtml(value) {
  return String(value ?? '')
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]*>/g, '');
}
export function truncate(value, length) {
  const characters = [...String(value ?? '')];
  return characters.length <= length ? characters.join('') : characters.slice(0, length - 3).join('') + '...';
}
export const isoDate = value => new Date(value).toISOString();

export function view(page) {
  const i18n = site.rawfeed_i18n;
  const multilang = i18n.langs.length > 1;
  const lang = multilang ? or(page.lang_code, i18n.default) : '';
  const langList = multilang ? i18n.langs : [];
  const langPaths = (multilang && i18n.paths[lang]) || {};
  const langInfo = multilang ? langList.find(item => item.code === lang) : undefined;
  const screen = multilang ? i18n.screen[lang] : site.data.screen;
  const generic = multilang ? i18n.generic[lang] : site.data.generic;

  const homePath = or(langPaths.home, '/');
  const blogPath = or(langPaths.blog, '/blog/');
  const pixelsPath = or(langPaths.pixels, '/pixels/');
  const tagsPath = or(langPaths.tags, '/blog/tags/');
  const localized = multilang && lang !== i18n.default;

  return {
    themeName: 'rawfeed',
    projectUrl: 'https://rawfeed.github.io/rawfeed-jekyll',
    i18n,
    multilang,
    lang,
    langList,
    langInfo,
    htmlLang: multilang ? langInfo?.bcp47 : or(site.rawfeed_lang.bcp47, 'en-US'),
    homePath,
    blogPath,
    pixelsPath,
    tagsPath,
    isWeblog: Boolean(page.url?.includes(blogPath) || page.layout?.includes('blog/')),
    homeUrl: relative(homePath),
    blogUrl: relative(blogPath),
    pixelsUrl: relative(pixelsPath),
    tagsUrl: relative(tagsPath),
    searchUrl: relative(blogPath + '?search=open'),
    feedUrl: relative(or(site.feed?.path, '/feed.xml')),
    jsPath: localized ? `/assets/js/${lang}/` : '/assets/js/',

    blog: screen.blog.blog,
    contact: screen.contact.contact,
    donate: screen.donate.donate,
    footer: screen.footer.footer,
    head: screen.head.head,
    home: screen.home.home,
    maintenance: screen.maintenance.maintenance,
    navbar: screen.navbar.navbar,
    pageData: screen.page.page,
    pixelsData: screen.pixels.pixels,
    pub: screen.pub.pub,
    resume: screen.resume,
    socials: screen.socials.socials,

    settings: generic.default,
    generic,
    siteTitle: generic.title,
    author: generic.author,
  };
}

// The class list most page containers share.
export const boxClasses = settings => [
  settings.background_focus && 'background_focus',
  settings.rounding && 'rounding',
];

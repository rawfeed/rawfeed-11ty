import fs from 'node:fs';
import * as sass from 'sass';
import { captcha } from '../../integrations.mjs';
import { files, liquid, preparePosts, site } from '../../site.mjs';

// Keep public URLs independent of the source layout. Only Liquid templates need locale variants.
const scripts = {
  'analytics.js': 'core/analytics.js',
  'analytics_loader.js': 'core/analytics-loader.js',
  'consent.js': 'core/consent.js',
  'default.js': 'core/default.js',
  'no_inframe.js': 'core/no-inframe.js',
  'theme_load.js': 'core/theme-load.js',
  'chart-loader.js': 'features/chart-loader.js',
  'charts.js': 'features/charts.js',
  'toc.js': 'features/toc.js',
  'details.js': 'features/details.js',
  'tabs.js': 'features/tabs.js',
  'tag_pages.js': 'features/tag-pages.js',
  'blog.js': 'pages/blog.js',
  'resume.js': 'pages/resume.js',
};
const templates = {
  'contact.js': 'pages/contact.js',
  'donate.js': 'pages/donate.js',
  'home.js': 'pages/home.js',
  'discus.js': 'features/discus.js',
  'search.js': 'features/search.js',
};

// Publish the Bootstrap files used by the theme. The complete distribution
// remains accessible during development for custom layouts and source maps.
const searchTemplate = 'src/templates/assets/blog_search.json';
const bootstrap = 'src/assets/vendors/bootstrap-5.2.3/';
const bootstrapRuntime = new Set(['css/bootstrap.min.css', 'js/bootstrap.bundle.min.js']);

export function getStaticPaths() {
  const paths = [];
  function add(file, source, localized = false) {
    paths.push({ params: { file }, props: { source, localized, lang: site.rawfeed_i18n.default } });
    if (!localized) return;
    const [folder, name] = file.split('/');
    for (const { code } of site.rawfeed_i18n.langs) {
      if (code === site.rawfeed_i18n.default) continue;
      paths.push({ params: { file: folder + '/' + code + '/' + name }, props: { source, localized, lang: code } });
    }
  }
  for (const source of files('src/assets')) {
    if (source.endsWith('.scss')) continue;
    if (!(process.env.NODE_ENV === "development") && source.startsWith(bootstrap) &&
        !bootstrapRuntime.has(source.slice(bootstrap.length))) continue;
    add(source.slice(11), source);
  }
  add('json/blog_search.json', searchTemplate, true);
  for (const [name, source] of Object.entries(scripts)) add('js/' + name, 'src/scripts/' + source);
  for (const [name, source] of Object.entries(templates)) add('js/' + name, 'src/scripts/' + source, true);
  return [...paths, { params: { file: 'css/style.css' }, props: {} }];
}

const types = {
  js: 'text/javascript', json: 'application/json', css: 'text/css',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', woff2: 'font/woff2',
};
export async function GET({ params: { file }, props: { source, localized, lang } }) {
  const headers = { 'Content-Type': types[file.split('.').pop()] || 'application/octet-stream' };
  if (file === 'css/style.css') {
    const source = fs.readFileSync('src/styles/entry.scss', 'utf8');
    const css = sass.compileString(source, { charset: false, loadPaths: [site.sass?.sass_dir || 'src/styles'], style: site.sass?.style === 'expanded' ? 'expanded' : 'compressed' }).css;
    return new Response('@layer vendor, theme;\n@layer theme {\n' + css + '\n}', { headers });
  }
  const bytes = fs.readFileSync(source);
  if (source === bootstrap + 'css/bootstrap.min.css') {
    const css = bytes.toString().replace(/^@charset "UTF-8";/, '');
    const sourceMap = css.match(/\s*\/\*# sourceMappingURL=[^*]+\*\/\s*$/)?.[0] || '';
    const body = sourceMap ? css.slice(0, -sourceMap.length) : css;
    const debug = (process.env.NODE_ENV === "development") ? sourceMap : '';
    return new Response('@layer vendor, theme;\n@layer vendor {\n' + body + '\n}' + debug, { headers });
  }
  if (!(process.env.NODE_ENV === "development") && (source.startsWith(bootstrap) ||
      source === 'src/assets/vendors/chartjs-4.6.3/chart.umd.js')) {
    const css = source.endsWith('.css');
    const sourceMapComment = css ? /\s*\/\*# sourceMappingURL=[^*]+\*\/\s*$/ : /\s*\/\/# sourceMappingURL=[^\r\n]+\s*$/;
    return new Response(bytes.toString().replace(sourceMapComment, ''), { headers });
  }
  if (!localized) return new Response(bytes, { headers });
  if (source === searchTemplate) await preparePosts();
  const template = bytes.toString().replace(/^---[ \t]*\r?\n[\s\S]*?^---[ \t]*(?:\r?\n|$)/m, (header, offset) => offset === 0 ? '' : header);
  // The contact script needs the captcha settings of its language.
  const form = captcha((site.rawfeed_i18n.screen[lang] || site.data.screen).head.head);
  const locals = {
    captcha_apps_script_url: form.appsScriptUrl,
    captcha_provider: form.provider,
    captcha_type: form.type,
    captcha_site_key: form.siteKey,
    captcha_action: form.action,
  };
  return new Response(await liquid(template, { lang_code: lang }, '', locals), { headers });
}

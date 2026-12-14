import fs from 'node:fs';
import { liquid, preparePosts, publicFiles, site, slug } from '../../site.mjs';

export function getStaticPaths() {
  const settings = { limit: 20, ...site.data.generic.feeds };
  const formats = settings.json ? ['xml', 'json'] : ['xml'];
  const paths = [];
  function add(output, format, lang, tag, full = settings.full_content === true) {
    paths.push({ params: { feed: output }, props: { format, page: {
      url: '/' + output, feed_lang: lang, lang_code: lang, feed_tag: tag,
      feed_limit: Math.min(1000, Math.max(1, Number(settings.limit) || 20)),
      feed_full: full,
    } } });
  }
  // Match jekyll-feed: the main blog feed includes each post's full content.
  const atomPath = (site.feed?.path || '/feed.xml').replace(/^\//, '');
  add(atomPath, 'xml', undefined, undefined, true);
  if (settings.json) add('feed.json', 'json');
  const langs = site.rawfeed_i18n.langs;
  const localized = settings.languages && langs.length > 1;
  for (const lang of localized ? langs.map(item => item.code) : [undefined]) {
    const prefix = lang ? 'feed/' + lang : 'feed';
    if (lang) for (const format of formats) add(prefix + '.' + format, format, lang);
    if (!settings.tags) continue;
    const tags = new Set(site.posts.filter(post => !lang || post.lang_code === lang).flatMap(post => post.tags));
    for (const tag of tags) for (const format of formats) {
      add(prefix + '/tags/' + slug(tag) + '.' + format, format, lang, tag);
    }
  }
  return [...paths, ...publicFiles.map(file => ({ params: { feed: file.slice(4) }, props: { file } }))];
}

export async function GET({ props: { format, page, file } }) {
  if (file) return new Response(fs.readFileSync(file));
  await preparePosts();
  const template = format === 'json' ? 'json.json' : 'atom.xml';
  const body = await liquid(fs.readFileSync('src/_includes/feed/' + template, 'utf8'), page);
  // Serve Atom as ordinary XML so browsers display it in the tab instead of
  // treating the less commonly supported Atom media type as a download.
  const type = format === 'json' ? 'application/feed+json' : 'application/xml; charset=utf-8';
  const headers = { 'Content-Type': type };
  if (format !== 'json') headers['Content-Disposition'] = 'inline; filename="feed.xml"';
  return new Response(body, { headers });
}

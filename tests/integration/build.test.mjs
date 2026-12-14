import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';

const read = file => fs.readFileSync('_site/' + file, 'utf8');

test('publishes the Rawfeed layout and linked assets', () => {
  const index = read('index.html');
  assert.match(index, /id="main-content"/);
  assert.match(index, /Welcome to RAWFeed/i);
  assert.match(read('pt-br/index.html'), /lang="pt-BR"/i);
  assert.ok(read('assets/css/style.css').length > 1000);
  for (const file of fs.readdirSync('_site', { recursive: true }).filter(name => name.endsWith('.html'))) {
    for (const [, url] of read(file).matchAll(/(?:href|src)="(\/(?!\/)[^"#?]*)/g)) {
      assert.ok(fs.existsSync('_site' + url), file + ' references missing ' + url);
    }
  }
});

test('publishes blog content, search and discovery endpoints', () => {
  const post = read('blog/content-styles-and-codeblocks/index.html');
  assert.match(post, /id="theology-h1"/);
  assert.match(post, /class="rouge-table"/);
  assert.match(post, /youtube-nocookie\.com\/embed/);
  const index = JSON.parse(read('assets/json/blog_search.json'));
  assert.ok(index.some(item => item.url === '/blog/content-styles-and-codeblocks/'));
  assert.match(read('feed.xml'), /<entry>/);
  assert.match(read('sitemap.xml'), /<loc>\/blog\/<\/loc>/);
  assert.match(read('robots.txt'), /User-agent: \*/);
});

test('credits Eleventy on pages using the shared footer', () => {
  for (const file of fs.readdirSync('_site', { recursive: true }).filter(f => f.endsWith('.html'))) {
    const html = read(file);
    if (!html.includes('footer-made-by')) continue;
    assert.match(html, /href="https:\/\/www\.11ty\.dev\/"[^>]*>Eleventy<\/a>/, file);
    assert.doesNotMatch(html, /theme for\s*<a[^>]*>Jekyll<\/a>/, file);
  }
});

test('opens kramdown {:target="_blank"} links in a new tab, in paragraphs and lists', () => {
  assert.match(read('index.html'), /<a href="https:\/\/www\.11ty\.dev\/" target="_blank" rel="noopener noreferrer">Eleventy<\/a>/);
  assert.match(read('licenses/index.html'), /<a href="https:\/\/creativecommons\.org\/licenses\/by\/4\.0\/" target="_blank"/);
  for (const file of fs.readdirSync('_site', { recursive: true }).filter(name => name.endsWith('.html'))) {
    assert.doesNotMatch(read(file), /\{:target/, file);
  }
});

test('sets the first theme from theme.default', () => {
  assert.match(read('index.html'), /data-theme-default="auto"/);
  assert.match(read('assets/css/style.css'), /@layer theme \{/);
  assert.match(read('assets/vendors/bootstrap-5.2.3/css/bootstrap.min.css'), /@layer vendor \{/);
});

test('shows the page path in the navbar with its slashes', () => {
  assert.match(read('blog/content-styles-and-codeblocks/index.html'), /~\/blog\/content-styles-and-codeblocks\//);
});

test('draws pages with Eleventy components: one weblog link and no leftover template tags', () => {
  const blog = read('blog/index.html');
  assert.match(blog, /class="subnav"/);
  assert.doesNotMatch(blog, />posts<\/a>/);
  assert.doesNotMatch(read('contact/index.html'), /include contact\//);
  assert.match(read('contact/index.html'), /function|doPost/);
  assert.ok(!fs.existsSync('_layouts/default.html') && !fs.existsSync('src/includes/layout/head.html'));
});

test('shows the description and tags of each post in the blog list', () => {
  const blog = read('blog/index.html');
  assert.match(blog, /class="blog-list__description"[^>]*>An example post for: Code Block and Styles</);
  assert.match(blog, /class="blog-list__tags"[\s\S]*?href="\/blog\/tags\/chart\/"/);
});

test('the clear control of the search is a link to the search field', () => {
  const blog = read('blog/index.html');
  assert.match(blog, /<a id="blog-search__btn-clean" class="blog-search__btn-clean text-link" href="#blog-search__input">/);
  assert.doesNotMatch(blog, /<button id="blog-search__btn-clean"/);
});

test('keeps a highlighted block with blank lines in one piece, one number per line', () => {
  const post = read('blog/content-styles-and-codeblocks/index.html');
  const blocks = [...post.matchAll(/<figure class="highlight language-rust">([\s\S]*?)<\/figure>/g)];
  assert.equal(blocks.length, 1);
  const [gutter, code] = [...blocks[0][1].matchAll(/<pre[^>]*>([\s\S]*?)<\/pre>/g)].map(([, text]) => text.split(/&#10;|\n/));
  assert.equal(gutter.length, code.length);
  assert.doesNotMatch(blocks[0][1], /<p>/);
});

test('draws the chart include as a canvas, not as text', () => {
  for (const page of ['blog/content-styles-and-codeblocks/index.html', 'any-page/index.html']) {
    const html = read(page);
    assert.match(html, /<div class="chart-box">\s*<canvas class="chart/, page);
    assert.doesNotMatch(html, /&lt;canvas/, page);
  }
});

test('the archive hangs the years and their posts from a tree', () => {
  if (!fs.existsSync('_site/blog/archive/index.html')) return; // the archive page is optional
  const archive = read('blog/archive/index.html');
  assert.match(archive, /<div class="archive__tree">\s*<section class="archive__year">\s*<h2 class="archive__group" id="year-\d{4}">/);
});

test('draws the accent color of each theme from layout.colors', () => {
  const html = read('index.html');
  assert.match(html, /<style>:root\[data-theme="light"\]\{--primary-color:#9D272A\}:root\[data-theme="dark"\]\{--primary-color:#F2A99D\}<\/style>/);
});

test('generated HTML has unique IDs and home titles have no dangling separator', async () => {
  const { load } = await import('cheerio');
  for (const file of fs.readdirSync('_site', { recursive: true }).filter(name => name.endsWith('.html'))) {
    const $ = load(read(file));
    const ids = new Set();
    for (const element of $('[id]')) {
      const id = $(element).attr('id');
      assert.ok(!ids.has(id), file + ' duplicates #' + id);
      ids.add(id);
    }
    if (file === 'index.html' || file === 'pt-br/index.html') {
      assert.ok($('title').text().trim());
      assert.doesNotMatch($('title').text(), /\|\s*$/);
    }
  }
});

test('loads browser scripts by feature and localizes only Liquid templates', () => {
  const scripts = file => [...read(file).matchAll(/<script[^>]+src="\/assets\/js\/([^"]+)"/g)]
    .map(match => match[1]).filter(name => !['default.js', 'no_inframe.js', 'theme_load.js'].includes(name)).sort();
  assert.deepEqual(scripts('index.html'), ['home.js']);
  assert.deepEqual(scripts('contact/index.html'), ['tabs.js']);
  assert.deepEqual(scripts('donate/index.html'), ['donate.js']);
  assert.deepEqual(scripts('pixels/index.html'), []);
  assert.deepEqual(scripts('blog/tags/index.html'), ['blog.js', 'search.js']);
  assert.deepEqual(scripts('pt-br/blog/index.html'), ['blog.js', 'pt-br/search.js']);
  assert.deepEqual(scripts('resume/index.html'), ['resume.js']);
  assert.deepEqual(scripts('any-page/index.html'), ['chart-loader.js', 'charts.js', 'details.js', 'tabs.js', 'toc.js']);
  assert.match(read('assets/js/pt-br/search.js'), /json\/pt-br\/blog_search\.json/);
  assert.ok(!fs.existsSync('_site/assets/js/pt-br/default.js'));
});

test('publishes only the Bootstrap runtime with its license notices', () => {
  const folder = 'assets/vendors/bootstrap-5.2.3/';
  const runtime = ['css/bootstrap.min.css', 'js/bootstrap.bundle.min.js'];
  const published = fs.readdirSync('_site/' + folder, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => entry.parentPath.slice(('_site/' + folder).length) + '/' + entry.name)
    .sort();
  assert.deepEqual(published, runtime);
  for (const asset of runtime) {
    assert.match(read(folder + asset), /Licensed under MIT/);
    assert.doesNotMatch(read(folder + asset), /sourceMappingURL=/);
  }
  assert.ok(!fs.existsSync('_site/assets/js/pt-br/toc.js'));
});


test('blog indexes and donations publish a single main heading', async () => {
  const { load } = await import('cheerio');
  for (const file of ['blog/index.html', 'pt-br/blog/index.html', 'donate/index.html']) {
    assert.equal(load(read(file))('main h1').length, 1, file);
  }
  assert.ok(load(read('donate/index.html'))('h2.donation__service__name').length > 0);
});

test('shows published pages from src/pages in the main menu', async () => {
  const { load } = await import('cheerio');
  const links = html => load(html)('nav.menu a');
  const menu = links(read('index.html'));
  const destinations = menu.map((_, link) => link.attribs.href).get();
  const pageDestinations = destinations.filter(url =>
    ['/contact/', '/resume/', '/any-page/', '/donate/'].includes(url));
  assert.deepEqual(pageDestinations, ['/contact/', '/resume/', '/any-page/', '/donate/']);
  assert.ok(!destinations.includes('/licenses/'));

  const contact = links(read('contact/index.html')).filter('[href="/contact/"]');
  assert.equal(contact.attr('aria-current'), 'page');
});

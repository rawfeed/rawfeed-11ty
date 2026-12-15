import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright-core';

const executablePath = process.env.CHROME_PATH || [
  '/usr/bin/google-chrome-stable', '/usr/bin/google-chrome', '/usr/bin/chromium',
  '/opt/google/chrome/chrome', chromium.executablePath(),
].find(file => existsSync(file));

test('browser regressions', async t => {
  if (!executablePath && !process.env.CI) return t.skip('Set CHROME_PATH to run browser tests');
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  const origin = 'http://localhost';
  const page = await browser.newPage({ baseURL: origin });
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));

  // Serve the production build in memory, without contacting external services.
  await page.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin !== origin) return route.abort();
    const file = path.join('_site', url.pathname, url.pathname.endsWith('/') ? 'index.html' : '');
    return existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
  });

  await t.test('terminal and contact link colors in both themes', async () => {
    const color = locator => locator.evaluate(element => getComputedStyle(element).color);

    for (const theme of ['light', 'dark']) {
      await page.goto('/');
      await page.fill('#terminal-command', 'theme ' + theme);
      await page.keyboard.press('Enter');
      await page.waitForSelector('html[data-theme="' + theme + '"]');
      const terminalLink = page.locator('.terminal-screen').getByText('Link color check');
      await page.locator('.terminal-history').evaluate(history => {
        history.insertAdjacentHTML('afterbegin', '<a href="#">Link color check</a>');
      });
      assert.equal(await color(terminalLink), 'rgb(170, 223, 148)');
      await terminalLink.hover();
      assert.equal(await terminalLink.evaluate(link => getComputedStyle(link).backgroundColor), 'rgb(170, 223, 148)');

      await page.goto('/contact/');
      await page.waitForSelector('html[data-theme="' + theme + '"]');
      // The default build displays the setup guide instead of the form.
      await page.locator('main').evaluate(main => {
        main.insertAdjacentHTML('afterbegin', `
          <form class="contact-form">
            <button class="text-link contact-form__submit" type="submit">Send color check</button>
            <a href="#">Link color check</a>
          </form>
        `);
      });
      const submit = page.getByRole('button', { name: 'Send color check' });
      const link = page.getByRole('link', { name: 'Link color check' });
      assert.equal(await color(submit), await color(link));
      await submit.hover();
      const submitHoverColor = await color(submit);
      await link.hover();
      assert.equal(submitHoverColor, await color(link));
      await link.focus();
      await page.keyboard.press('Shift+Tab');
      assert.equal(await submit.evaluate(button => button.matches(':focus-visible')), true);
    }
  });

  await t.test('contact fits narrow screens and each tab group works independently', async () => {
    await page.goto('/contact/');
    for (const width of [320, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width);
    }
    const groups = page.locator('.tabs-wrap');
    assert.equal(await groups.count(), 3);
    for (const group of await groups.all()) {
      const last = group.locator('.tab-btn').last();
      await last.click();
      assert.ok(await group.locator('.tab-panel').last().isVisible());
    }
    assert.equal(await page.locator('.tab-btn.active').count(), 3);
  });

  await t.test('tabs expose their panels and keep one tab in the tab order', async () => {
    await page.goto('/contact/');
    const group = page.getByRole('tablist').first();
    const tabs = group.getByRole('tab');
    const first = tabs.first();
    const last = tabs.last();
    await first.focus();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await last.getAttribute('aria-selected'), 'true');
    assert.equal(await first.getAttribute('tabindex'), '-1');
    const panel = page.getByRole('tabpanel').first();
    assert.equal(await panel.getAttribute('id'), await last.getAttribute('aria-controls'));
    assert.equal(await page.evaluate(() => document.activeElement.id), await last.getAttribute('id'));
    await page.keyboard.press('Home');
    assert.equal(await first.getAttribute('aria-selected'), 'true');
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement.id), await first.getAttribute('aria-controls'));
  });

  await t.test('retry preserves the search query and Escape restores focus', async () => {
    await page.route('**/blog_search.json', route => route.fulfill({ status: 503 }), { times: 1 });
    await page.goto('/blog/?search=open');
    const input = page.locator('#blog-search__input');
    await input.fill('eleventy');
    await page.locator('#blog-search__error').waitFor();
    await page.click('#blog-search__retry');
    await page.locator('#blog-search__results li').first().waitFor();
    assert.equal(await input.inputValue(), 'eleventy');
    assert.equal(await page.locator('#blog-search__error').isVisible(), false);
    await page.click('#blog-search__btn-clean');
    assert.equal(await input.inputValue(), '');
    await page.keyboard.press('Escape');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'blog-search__btn');
  });

  await t.test('dynamic metadata matches direct visits and browser history', async () => {
    const metadata = () => page.evaluate(() => [
      document.title,
      ...Array.from(document.head.querySelectorAll(
        'meta[name="description"],meta[property^="og:"],meta[name^="twitter:"],link[rel="canonical"],link[hreflang],script[type="application/ld+json"]'
      ), node => node.outerHTML).sort(),
    ]);
    await page.goto('/blog/tags/');
    const tags = await metadata();
    assert.equal(await page.locator("main h1").count(), 1);
    await page.goto('/blog/');
    const blog = await metadata();
    await page.evaluate(() => { window.sameDocument = true; });
    await page.click('.subnav a[href*="/tags/"]');
    await page.waitForSelector('#weblog-content[data-view="blog/tags"]');
    assert.deepEqual(await metadata(), tags);
    await page.goBack();
    await page.waitForSelector('#weblog-content[data-view="blog/index"]');
    assert.deepEqual(await metadata(), blog);
    assert.ok(await page.evaluate(() => window.sameDocument));
    assert.equal(await page.locator(".list-header h1").count(), 1);
  });

  await t.test('search initializes when entering the blog from tags', async () => {
    await page.goto('/blog/tags/');
    await page.click('#blog-search__btn');
    await page.fill('#blog-search__input', 'eleventy');
    await page.locator('#blog-search__results li').first().waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#blog-search').isVisible(), false);
  });

  await t.test('Markdown features initialize together', async () => {
    await page.goto('/any-page/');
    await page.locator('.tab-btn').last().click();
    assert.ok(await page.locator('.tab-panel').last().isVisible());
    await page.locator('details:has(.details-content-wrapper) summary').first().click();
    await page.waitForSelector('details[open] .details-content-wrapper');
    await page.waitForSelector('canvas.chart[data-rendered="1"]');
  });

  await t.test('Markdown list markers stay out of the archive and post tags', async () => {
    const markers = selector => page.locator(selector).evaluateAll(items =>
      [...new Set(items.map(item => getComputedStyle(item).listStyleType))]
    );
    await page.goto('/any-page/');
    assert.deepEqual(await markers('.markdown-content ol > li:not(.task-list-item)'), ['decimal']);
    await page.goto('/blog/archive/');
    assert.deepEqual(await markers('.archive li'), ['none']);
    await page.goto('/blog/welcome-to-eleventy/');
    assert.deepEqual(await markers('.post-tags__item'), ['none']);
  });

  await t.test('theme commands and single-page A4 résumé with a long contact', async () => {
    await page.goto('/');
    for (const theme of ['light', 'dark']) {
      await page.fill('#terminal-command', 'theme ' + theme);
      await page.keyboard.press('Enter');
      await page.waitForSelector('html[data-theme="' + theme + '"]');
    }
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto('/resume/');
    await page.locator('.resume-contact .section-item').first().evaluate(item => {
      item.textContent = 'a'.repeat(110) + '@example.com';
    });
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
    const pdf = await page.pdf({ format: 'A4' });
    assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)?.length, 1);
  });

  assert.deepEqual(errors, []);
});

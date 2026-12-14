import { absolute, relative, site } from '../../../site.mjs';
import { analytics, captcha } from '../../../integrations.mjs';
import { isoDate, or, production, stripHtml, truncate, view } from '../../../view.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function Head(props) {
  const { page } = props;
  const v = view(page);
  const { head, navbar, socials, footer, generic, settings, siteTitle } = v;
  
  const pageTitle = String(page.title ?? '').replaceAll('/', '');
  const documentTitle = page.url === v.homePath
    ? [
        or(String(siteTitle ?? '').replaceAll('/', ''), v.themeName),
        (site.url ?? '') + (site.baseurl ?? ''),
      ].filter(Boolean).join(' | ')
    : `${pageTitle.slice(0, 1).toUpperCase()}${pageTitle.slice(1)} | ${or(siteTitle, v.themeName)}`;
  const description = truncate(stripHtml(or(page.description, navbar.description)), 160);
  const canonical = absolute(page.url);
  const title = or(page.title, siteTitle);
  const author = or(page.author, v.author);
  const translations = v.langList.filter(item => item.code !== v.lang && page.translations?.[item.code]);
  const defaultTranslation = v.lang === v.i18n.default ? page.url : page.translations?.[v.i18n.default];
  
  // Social image: `image:` in the front matter, then `seo.image` in src/_data/site.yaml.
  const image = String(or(page.image, generic.seo?.image) ?? '').trim();
  const socialImage = image && (image.includes('://') ? image : absolute(image));
  const isPost = page.layout === 'blog/post';
  const usernames = (socials.links || [])
    .filter(item => item.url?.includes('x.com'))
    .map(item => item.url.replaceAll('https://x.com/', ''))
    .filter(name => name.trim());
  
  // "<" is written as <, so a value can never close the script element.
  const jsonLd = JSON.stringify({
    '@context': 'https://schema.org',
    ...(isPost
      ? {
          '@type': 'BlogPosting',
          datePublished: isoDate(page.date),
          ...(page.update_date ? { dateModified: isoDate(page.update_date) } : {}),
          mainEntityOfPage: { '@type': 'WebPage', '@id': canonical },
          ...(socialImage ? { image: socialImage } : {}),
          author: { '@type': 'Person', name: author },
        }
      : { '@type': 'WebSite' }),
    description,
    headline: title,
    name: siteTitle,
    url: canonical,
  }).replaceAll('<', '\\u003c');
  
  // No 'unsafe-inline' in script-src: every script is a file on this site or a listed host.
  // style-src keeps 'unsafe-inline' because the theme and posts use style attributes.
  // HSTS, COOP, COEP and frame-ancestors only work as HTTP response headers, so they are not here.
  const form = production() ? captcha(head) : { enabled: false };
  const stats = analytics(head);
  let csp = '';
  if (production()) {
    const turnstile = form.provider === 'turnstile';
    const google = head.google.analytics?.enable === true && head.google.analytics.id !== '';
    const disqus = v.blog.post.comments?.provider === 'disqus';
    const list = name => (head.csp?.[name] || []).join(' ');
    const directive = (...parts) => parts.filter(Boolean).join(' ') + ';';
    const disqusHosts = disqus ? 'https://*.disqus.com https://*.disquscdn.com' : '';
    csp = [
      "default-src 'self';",
      directive("img-src 'self' data:", list('img-src'),
        google && 'https://www.google-analytics.com https://www.googletagmanager.com', disqusHosts),
      directive("script-src 'self'", list('script-src'),
        form.enabled && (turnstile ? 'https://challenges.cloudflare.com' : 'https://www.google.com https://www.gstatic.com'),
        google && 'https://www.googletagmanager.com', stats.script.join(' '), disqusHosts),
      directive("style-src 'self' 'unsafe-inline'", list('style-src'), disqus && 'https://*.disquscdn.com'),
      directive("font-src 'self'", list('font-src'), 'data:'),
      directive("connect-src 'self'", list('connect-src'),
        form.enabled && 'https://script.google.com https://script.googleusercontent.com' + (turnstile ? '' : ' https://www.google.com'),
        google && 'https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com',
        stats.connect.join(' '), disqusHosts),
      directive('frame-src', list('frame-src'),
        form.enabled && (turnstile ? 'https://challenges.cloudflare.com' : 'https://www.google.com https://recaptcha.google.com')),
      directive("media-src 'self'", list('media-src')),
      "object-src 'none';",
      "base-uri 'self';",
      "form-action 'self';",
    ].join(' ');
  }
  
  // Fonts are served from this site. Only the bundled family chosen in default.font.style is loaded.
  const fontSlug = String(settings.font?.style ?? '').split(',')[0].replaceAll("'", '').replaceAll('"', '')
    .trim().toLowerCase().replaceAll(' ', '-');
  const bundledFont = ['ubuntu', 'inconsolata', 'jetbrains-mono', 'roboto-mono', 'open-sans', 'suse-mono'].includes(fontSlug);
  // Validate CSS values before interpolating settings into the style element.
  const hexColor = value => /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i
    .test(String(value ?? '').trim()) ? String(value).trim() : null;
  const colors = generic.layout?.colors;
  const themeOverrides = ['light', 'dark'].map(mode => {
    const palette = colors?.palette?.[mode];
    const variables = {
      'primary-color': colors?.accent?.[mode],
      'bg-color': palette?.background,
      'text-color': palette?.text,
      'text-muted-color': palette?.muted,
      'border-color': palette?.border,
    };
    const declarations = Object.entries(variables).flatMap(([key, value]) => {
      const color = hexColor(value);
      return color ? [`--${key}:${color}`] : [];
    });
    return declarations.length ? `:root[data-theme="${mode}"]{${declarations.join(';')}}` : '';
  }).join('');
  const customCss = site.static_files.some(file => file.path === '/assets/css/custom.css');
  const jsonFeed = generic.feeds?.json === true &&
    relative(generic.feeds.languages === true && v.multilang ? `/feed/${v.lang}.json` : '/feed.json');
  const analyticsJson = JSON.stringify(stats.items);
  return html`
<head>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta charset="utf-8">
  <title>${documentTitle}</title>

  ${raw("<!-- SEO -->")}
  <meta name="description"${attr("content", description)}>
  <meta name="author"${attr("content", author)}>
  <meta property="og:title"${attr("content", title)}>
  ${v.multilang ? html`
    <meta property="og:locale"${attr("content", v.langInfo.og)}>
    ${translations.map(item => html`<meta property="og:locale:alternate"${attr("content", item.og)}>`)}
  ` : html`
    <meta property="og:locale"${attr("content", v.htmlLang.replaceAll('-', '_'))}>
    <meta property="og:locale:alternate" content="en_US">
  `}
  <meta property="og:description"${attr("content", description)}>
  <link rel="canonical"${attr("href", canonical)}>
  <meta property="og:url"${attr("content", canonical)}>
  ${v.multilang && html`
    <link rel="alternate"${attr("hreflang", v.langInfo.bcp47)}${attr("href", canonical)}>
    ${translations.map(item => html`<link rel="alternate"${attr("hreflang", item.bcp47)}${attr("href", absolute(page.translations[item.code]))}>`)}
    ${defaultTranslation && html`<link rel="alternate" hreflang="x-default"${attr("href", absolute(defaultTranslation))}>`}
  `}
  <meta property="og:site_name"${attr("content", siteTitle)}>
  <meta property="og:type"${attr("content", isPost ? 'article' : 'website')}>
  ${isPost && html`
    <meta property="article:published_time"${attr("content", isoDate(page.date))}>
    ${page.update_date && html`<meta property="article:modified_time"${attr("content", isoDate(page.update_date))}>`}
  `}
  ${socialImage ? html`
    <meta property="og:image"${attr("content", socialImage)}>
    <meta name="twitter:image"${attr("content", socialImage)}>
    <meta name="twitter:card" content="summary_large_image">
  ` : html`<meta name="twitter:card" content="summary">`}
  <meta name="twitter:title"${attr("content", title)}>
  ${usernames.map(name => html`
    <meta name="twitter:site"${attr("content", '@' + name)}>
    <meta name="twitter:creator"${attr("content", '@' + name)}>
  `)}
  <meta name="robots" content="index, follow">
  <script type="application/ld+json">${raw(jsonLd)}</script>
  ${raw("<!-- SEO -->")}

  ${production() && html`
    <script${attr("src", relative('/assets/js/no_inframe.js'))}></script>
    <meta http-equiv="Content-Security-Policy"${attr("content", csp)}>
  `}

  <link rel="icon" type="image/png"${attr("href", relative('/assets/images/favicon.png'))}>
  <link rel="apple-touch-icon"${attr("href", relative('/assets/images/favicon.png'))}>

  ${head.google.site_verification !== '' && html`<meta name="google-site-verification"${attr("content", head.google.site_verification ?? '')}>`}

  ${page.layout === "resume" && fontSlug !== "open-sans" && html`<link rel="stylesheet"${attr("href", relative("/assets/fonts/open-sans/open-sans.css"))}>`}
  ${bundledFont && html`<link rel="stylesheet"${attr("href", relative(`/assets/fonts/${fontSlug}/${fontSlug}.css`))}>`}
  <link rel="stylesheet"${attr("href", relative('/assets/vendors/bootstrap-5.2.3/css/bootstrap.min.css'))}>

  ${raw("<!-- fixes FOUC/flicker in firefox -->")}
  <script${attr("src", relative('/assets/js/theme_load.js'))}></script>

  <link rel="stylesheet"${attr("href", relative('/assets/css/style.css'))}>
  ${themeOverrides && html`<style>${raw(themeOverrides)}</style>`}
  ${customCss && html`<link rel="stylesheet"${attr("href", relative('/assets/css/custom.css'))}>`}

  <link rel="alternate" type="application/atom+xml"${attr("title", siteTitle)}${attr("href", v.feedUrl)}>
  ${jsonFeed && html`<link rel="alternate" type="application/feed+json"${attr("title", siteTitle)}${attr("href", jsonFeed)}>`}

  ${stats.items.length > 0 && (footer.consent?.enable === true ? html`
    ${raw("<!-- With the consent banner, nothing loads until the visitor accepts: consent.js reads this list. -->")}
    <script type="application/json" id="analytics-items">${raw(analyticsJson.replaceAll('<', '\\u003c'))}</script>
    <script${attr("src", relative('/assets/js/consent.js'))}${attr("data-title", or(footer.consent.message, 'This site uses analytics to count visits.'))}${attr("data-accept", or(footer.consent.accept, 'Accept'))}${attr("data-decline", or(footer.consent.decline, 'Decline'))}${attr("data-label", or(footer.consent.label, 'Cookie consent'))}${attr("defer", true)}></script>
  ` : html`<script${attr("src", relative('/assets/js/analytics_loader.js'))}${attr("data-items", analyticsJson)}></script>`)}
</head>
`;
}


// Turns any link to a video into what {% include markdown/video %} draws:
//   { kind: 'iframe', src, href }  a player of YouTube, Vimeo, Dailymotion or of a host in csp.frame-src
//   { kind: 'file', src, href }    a video file, played by the browser
//   { kind: 'link', href }         any other page: it cannot be embedded, so it is only linked
const FILE = /\.(mp4|m4v|webm|ogv|ogg|mov)$/i;

// "90", "90s" or "1h2m3s" -> seconds.
function seconds(value) {
  const match = String(value ?? '').match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/);
  return match ? Number(match[1] || 0) * 3600 + Number(match[2] || 0) * 60 + Number(match[3] || 0) : 0;
}

function youtube(url) {
  const [first, second] = url.pathname.split('/').filter(Boolean);
  const short = url.hostname === 'youtu.be';
  // Embed addresses keep their path and query on the privacy-enhanced domain.
  if (!short && first === 'embed') {
    url.hostname = 'www.youtube-nocookie.com';
    return url.href;
  }
  const id = short ? first
    : first === 'watch' ? url.searchParams.get('v')
    : ['shorts', 'live', 'v'].includes(first) ? second
    : null;
  const list = url.searchParams.get('list');
  if (!id && !list) return null;
  const embed = new URL('https://www.youtube-nocookie.com/embed/' + encodeURIComponent(id || 'videoseries'));
  if (list) embed.searchParams.set('list', list);
  const start = seconds(url.searchParams.get('t') || url.searchParams.get('start'));
  if (start) embed.searchParams.set('start', String(start));
  return embed.href;
}

function vimeo(url) {
  if (url.hostname === 'player.vimeo.com') return url.href;
  // vimeo.com/<id>, vimeo.com/<id>/<key of an unlisted video> or vimeo.com/channels/x/<id>
  const match = url.pathname.match(/(?:^|\/)(\d+)(?:\/([a-z0-9]+))?\/?$/i);
  if (!match) return null;
  const embed = new URL('https://player.vimeo.com/video/' + match[1]);
  const key = match[2] || url.searchParams.get('h');
  if (key) embed.searchParams.set('h', key);
  return embed.href;
}

function dailymotion(url) {
  const match = url.hostname === 'dai.ly'
    ? url.pathname.match(/^\/([a-z0-9]+)/i)
    : url.pathname.match(/^\/(?:embed\/)?video\/([a-z0-9]+)/i);
  return match ? 'https://www.dailymotion.com/embed/video/' + match[1] : null;
}

const PROVIDERS = [
  [/^(youtu\.be|((www|m|music)\.)?youtube\.com|(www\.)?youtube-nocookie\.com)$/, youtube],
  [/^((www|player)\.)?vimeo\.com$/, vimeo],
  [/^((www\.)?dailymotion\.com|dai\.ly)$/, dailymotion],
];

export function video(value, frameHosts = []) {
  const text = String(value ?? '').trim();
  // A file of the site itself, such as /assets/videos/demo.mp4.
  if (/^\/(?!\/)/.test(text)) {
    return { kind: FILE.test(text.split(/[?#]/)[0]) ? 'file' : 'link', src: text, href: text };
  }
  let url;
  try {
    url = new URL(text.startsWith('//') ? 'https:' + text : /^[a-z][a-z0-9+.-]*:/i.test(text) ? text : 'https://' + text);
  } catch {
    url = null;
  }
  if (!text || !url || !['http:', 'https:'].includes(url.protocol)) {
    throw new Error(`markdown/video: "${text}" is not a link to a video`);
  }
  const href = url.href;
  if (FILE.test(url.pathname)) return { kind: 'file', src: href, href };
  const provider = PROVIDERS.find(([host]) => host.test(url.hostname));
  if (provider) {
    const src = provider[1](url);
    return src ? { kind: 'iframe', src, href } : { kind: 'link', href };
  }
  return frameHosts.includes(url.origin) ? { kind: 'iframe', src: href, href } : { kind: 'link', href };
}

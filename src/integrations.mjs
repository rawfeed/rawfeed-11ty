// Anti-robot (captcha) settings of the contact page and the analytics scripts (src/_data/integrations.yaml).
import { relative, site, slug } from './site.mjs';
import { isBlank, or, production } from './view.mjs';

const text = value => String(or(value, '')).trim();

export function captcha(head) {
  const settings = head.captcha || {};
  const result = {
    provider: text(settings.provider).toLowerCase(),
    siteKey: '',
    type: '',
    action: 'contact',
    theme: 'auto',
    appsScriptUrl: text(head.google.apps_script?.url),
  };
  if (result.provider === 'fraud_defense') {
    result.siteKey = text(settings.fraud_defense?.site_key);
    result.type = String(or(settings.fraud_defense?.type, 'score')).trim().toLowerCase();
    if (result.type !== 'checkbox') result.type = 'score';
    result.action = String(or(settings.fraud_defense?.action, 'contact')).trim();
  } else if (result.provider === 'turnstile') {
    result.siteKey = text(settings.turnstile?.site_key);
    result.type = 'widget';
    result.action = String(or(settings.turnstile?.action, 'contact')).trim();
    result.theme = String(or(settings.turnstile?.theme, 'auto')).trim().toLowerCase();
  } else {
    // DEPRECATED (v1.1.0): head.google.recaptcha.pubkey
    const legacy = text(head.google.recaptcha?.pubkey);
    result.provider = legacy ? 'fraud_defense' : '';
    if (legacy) {
      result.type = 'legacy';
      result.siteKey = legacy;
    }
  }
  result.enabled = Boolean(result.provider && result.siteKey && result.appsScriptUrl);
  return result;
}

// A host is used only when it is https://host, with no spaces, quotes, ";" or ",": a bad value is
// ignored, so a typo cannot add anything to the Content Security Policy.
function safeHost(value) {
  if (/[ ;,"'<]/.test(value)) return '';
  const host = value.split('/').slice(0, 3).join('/');
  return host.includes('https://') ? host : '';
}

// Runs only in production builds: { items: [{ src, attrs }], script: [hosts], connect: [hosts] }.
export function analytics(head) {
  const result = { items: [], script: [], connect: [] };
  if (!production()) return result;
  const add = (src, attrs, script, connect) => {
    result.items.push({ src, attrs });
    if (script) result.script.push(script);
    if (connect) result.connect.push(connect);
  };
  const google = head.google.analytics;
  if (google?.enable === true && google.id !== '') {
    const domain = String(site.url ?? '').replace('https://', '').replace('http://', '').split('/')[0] || null;
    add(relative('/assets/js/analytics.js'), { 'data-id': google.id, 'data-domain': domain });
  }
  if (head.plausible?.enable === true && !isBlank(head.plausible.domain)) {
    const host = safeHost(String(or(head.plausible.host, 'https://plausible.io')).trim());
    if (host) add(host + '/js/script.js', { 'data-domain': head.plausible.domain, defer: '' }, host, host);
  }
  if (head.umami?.enable === true && !isBlank(head.umami.website_id)) {
    const host = safeHost(String(or(head.umami.host, 'https://cloud.umami.is')).trim());
    if (host) add(host + '/script.js', { 'data-website-id': head.umami.website_id, defer: '' }, host, host);
  }
  // GoatCounter: the count endpoint is https://CODE.goatcounter.com/count, or `host` when self-hosted.
  if (head.goatcounter?.enable === true && !isBlank(head.goatcounter.code)) {
    let host = text(head.goatcounter.host);
    if (!host) host = 'https://' + slug(String(head.goatcounter.code).trim()) + '.goatcounter.com';
    host = safeHost(host);
    if (host) add('https://gc.zgo.at/count.js', { 'data-goatcounter': host + '/count', async: '' }, 'https://gc.zgo.at', host);
  }
  return result;
}

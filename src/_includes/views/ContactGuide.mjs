import fs from 'node:fs';
import { captcha } from '../../integrations.mjs';
import { highlightBlock } from '../../site.mjs';
import { boxClasses, or, view } from '../../view.mjs';
import { html, raw, attr } from "../../lib/rendering/html.mjs";

export default function ContactGuide(props) {
  // Contact page tutorial, shown while the e-mail form is not configured.

  const { page } = props;
  const v = view(page);
  const form = captcha(v.head);
  const script = fs.readFileSync('src/_includes/contact/google-apps-script.gs', 'utf8');
  const samples = [
    `google:
  apps_script:
    url: https://script.google.com/macros/s/AKfy.../exec
captcha:
  provider: fraud_defense
  fraud_defense:
    site_key: 6Lc...
    type: score
    action: contact`,
    `google:
  apps_script:
    url: https://script.google.com/macros/s/AKfy.../exec
captcha:
  provider: turnstile
  turnstile:
    site_key: 0x4AAAA...
    theme: auto
    action: contact`,
  ];
  return html`
<div${attr("class", ['contact-disabled', 'markdown-content', ...boxClasses(v.settings)])}>

  <h1 class="contact-disabled__title">Warning: Email form disabled</h1>

  <p>
    The contact form sends e-mails through <strong>Google Apps Script</strong> and blocks robots with
    <strong>Google Cloud Fraud Defense</strong> (the evolution of Google reCAPTCHA) <strong>or</strong>
    <strong>Cloudflare Turnstile</strong>. The form stays disabled until the items below are set in
    <code>src/_data/integrations.yaml</code>. Follow the steps on this page (about 15 minutes).
  </p>

  <table class="contact-disabled__status">
    <thead>
      <tr><th>Setting (<code>src/_data/integrations.yaml</code>)</th><th>Status</th></tr>
    </thead>
    <tbody>
      <tr>
        <td><code>services.captcha.provider</code></td>
        <td>${form.provider ? html`✅ <code>${form.provider}</code>${form.type === 'legacy' && html` (deprecated <code>services.google.recaptcha.pubkey</code>)`}` : html`❌ empty`}</td>
      </tr>
      <tr>
        <td><code>services.captcha.&lt;provider&gt;.site_key</code></td>
        <td>${form.siteKey ? html`✅ set` : html`❌ empty`}</td>
      </tr>
      <tr>
        <td><code>services.google.apps_script.url</code></td>
        <td>${form.appsScriptUrl ? html`✅ set` : html`❌ empty`}</td>
      </tr>
    </tbody>
  </table>

  <h2>How it works</h2>

  <ol>
    <li>The visitor fills in the form and the anti-robot widget creates a <strong>token</strong> (single-use, expires in a few minutes).</li>
    <li>The page sends the message and the token to your <strong>Google Apps Script</strong> Web app.</li>
    <li>The script checks the token with Google or Cloudflare, using a <strong>secret key</strong> stored only inside the script.</li>
    <li>If the token is valid, the script sends the message to your e-mail with <code>MailApp</code>.</li>
  </ol>

  <blockquote>
    <p>Only the <strong>public</strong> site key goes into your site. Secret keys and API keys stay in the
      <em>Script Properties</em> of the Apps Script and are never published.</p>
  </blockquote>

  <h2>Step 1 — Choose the anti-robot provider</h2>

  <table>
    <thead>
      <tr><th><span class="visually-hidden">Option</span></th><th>Google Cloud Fraud Defense</th><th>Cloudflare Turnstile</th></tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>What it is</strong></td>
        <td>The new name of Google reCAPTCHA, now part of Google Cloud.</td>
        <td>Cloudflare's privacy-friendly CAPTCHA alternative.</td>
      </tr>
      <tr>
        <td><strong>Account</strong></td>
        <td>Google account + Google Cloud project.</td>
        <td>Free Cloudflare account (your site does <strong>not</strong> need to use Cloudflare).</td>
      </tr>
      <tr>
        <td><strong>Cost</strong></td>
        <td>10,000 assessments per month for free; billing must be enabled above that.</td>
        <td>Free.</td>
      </tr>
      <tr>
        <td><strong>Visitor experience</strong></td>
        <td><em>Score</em> key: invisible. <em>Checkbox</em> key: "I'm not a robot" box.</td>
        <td>Usually one click or nothing at all (<em>Managed</em> mode).</td>
      </tr>
      <tr>
        <td><strong><code>provider</code> value</strong></td>
        <td><code>fraud_defense</code></td>
        <td><code>turnstile</code></td>
      </tr>
    </tbody>
  </table>

  <h2>Step 2 — Create the keys</h2>

  <div class="tabs-start" aria-hidden="true"></div>

  <p>tab1: Google Cloud Fraud Defense</p>

  <ol>
    <li>Open
      <a href="https://console.cloud.google.com/security/recaptcha" target="_blank" rel="noopener">Google Cloud console › Security › Fraud Defense</a>
      and select (or create) a project. If asked, enable the <strong>reCAPTCHA Enterprise API</strong>.</li>
    <li>In the <strong>Keys</strong> tab click <strong>Create key</strong>:
      <ul>
        <li><strong>Display name:</strong> anything, e.g. <code>my-site-contact</code>;</li>
        <li><strong>Application type:</strong> <code>Web</code>;</li>
        <li><strong>Domain list:</strong> your domain, e.g. <code>example.com</code> (subdomains are included). Add <code>localhost</code> to test with <code>jekyll serve</code>;</li>
        <li><strong>Key type:</strong> <strong>Score-based</strong> (invisible, recommended) or <strong>Checkbox</strong>. Write down your choice: it goes into <code>type</code> in Step 6.</li>
      </ul>
    </li>
    <li>Click <strong>Create key</strong> and copy the <strong>Key ID</strong>. This is the public <strong>site key</strong>.</li>
  </ol>

  <p>Now choose how the Apps Script will check the tokens:</p>

  <h3>Option A — CreateAssessment (recommended)</h3>

  <ol>
    <li>Copy the <strong>Project ID</strong> (shown in the project selector at the top of the console).</li>
    <li>Go to
      <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noopener">APIs & Services › Credentials</a>
      › <strong>Create credentials</strong> › <strong>API key</strong>.</li>
    <li>Edit the new key: <strong>API restrictions</strong> › <strong>Restrict key</strong> › select only
      <strong>reCAPTCHA Enterprise API</strong> › <strong>Save</strong>. Leave <em>Application restrictions</em> as
      <em>None</em> (the request comes from Google's servers, not from the browser).</li>
    <li>Copy the <strong>API key</strong>.</li>
  </ol>

  <h3>Option B — Legacy secret key (SiteVerify)</h3>

  <ol>
    <li>In the <strong>Keys</strong> tab click your key › <strong>Integration</strong> tab.</li>
    <li>Click <strong>Use legacy key</strong> (or <em>Integrate with a third-party service or plugin</em>) and copy the <strong>secret key</strong>.</li>
  </ol>

  <blockquote>
    <p>Google keeps SiteVerify only for old integrations; prefer Option A. Without a billing account the score has
      only 4 levels (0.1, 0.3, 0.7, 0.9), and above the free quota SiteVerify answers "success" to every token.</p>
  </blockquote>

  <p>tab2: Cloudflare Turnstile</p>

  <ol>
    <li>Log in to
      <a href="https://dash.cloudflare.com/?to=/:account/turnstile" target="_blank" rel="noopener">Cloudflare dashboard › Turnstile</a>
      and click <strong>Add widget</strong>.</li>
    <li><strong>Widget name:</strong> anything. <strong>Hostnames:</strong> your domain, e.g. <code>example.com</code>.</li>
    <li><strong>Widget mode:</strong> <code>Managed</code> (recommended), <code>Non-interactive</code> or <code>Invisible</code>.</li>
    <li>Click <strong>Create</strong> and copy the <strong>Site Key</strong> (public) and the <strong>Secret Key</strong> (private).</li>
  </ol>

  <p>To test locally (<code>localhost</code>) use Cloudflare's test keys, always in pairs:</p>

  <table>
    <thead>
      <tr><th>Site key</th><th>Secret key</th><th>Result</th></tr>
    </thead>
    <tbody>
      <tr><td><code>1x00000000000000000000AA</code></td><td><code>1x0000000000000000000000000000000AA</code></td><td>always passes</td></tr>
      <tr><td><code>2x00000000000000000000AB</code></td><td><code>2x0000000000000000000000000000000AA</code></td><td>always fails</td></tr>
    </tbody>
  </table>

  ${raw("<!-- endtabs -->")}
<div class="tabs-end" aria-hidden="true"></div>

  <h2>Step 3 — Create the Google Apps Script</h2>

  <ol>
    <li>Open <a href="https://script.google.com" target="_blank" rel="noopener">script.google.com</a> with the Google account
      that will send the e-mails and click <strong>New project</strong>. Rename it, e.g. <code>my-site-contact</code>.</li>
    <li>Delete everything in <code>Code.gs</code> and paste the script below.</li>
    <li>Edit the constants at the top of the script (table below) and save (<kbd>Ctrl</kbd>+<kbd>S</kbd>).</li>
  </ol>

  ${raw(highlightBlock(script, 'javascript', true))}

  <table>
    <thead>
      <tr><th>Constant</th><th>What to put</th></tr>
    </thead>
    <tbody>
      <tr><td><code>TO_ADDRESS</code></td><td>E-mail that receives the messages.</td></tr>
      <tr><td><code>SITE</code></td><td>Your site URL, e.g. <code>https://example.com</code>.</td></tr>
      <tr><td><code>LOGO_URL</code></td><td>Logo shown in the e-mail (<code>""</code> to hide it).</td></tr>
      <tr><td><code>MINIMUM_MESSAGE</code></td><td>Same value as <code>contact.message.characters.min</code> in <code>_config/screen/contact.ts</code>.</td></tr>
      <tr><td><code>MAXIMUM_MESSAGE</code></td><td>Longest message accepted.</td></tr>
      <tr><td><code>EXPECTED_ACTION</code></td><td>Same value as <code>action</code> in <code>services.captcha</code> (default <code>contact</code>).</td></tr>
      <tr><td><code>MIN_SCORE</code></td><td>Fraud Defense only: lowest score accepted, from <code>0.0</code> (bot) to <code>1.0</code> (human).</td></tr>
      <tr><td><code>ALLOWED_HOSTNAMES</code></td><td>Domains allowed to use the form (subdomains included). <code>[]</code> disables this check.</td></tr>
      <tr><td><code>RATE_LIMIT_SECONDS</code></td><td>Time an e-mail address must wait between two messages.</td></tr>
      <tr><td><code>DATE_LOCALE</code></td><td>Date format in the e-mail footer, e.g. <code>en-US</code>, <code>pt-BR</code>.</td></tr>
    </tbody>
  </table>

  <h2>Step 4 — Store the secret keys (Script Properties)</h2>

  <p>In the Apps Script editor click <strong>Project Settings</strong> (gear icon) › <strong>Script Properties</strong>
    › <strong>Add script property</strong> and add the properties of your provider:</p>

  <div class="tabs-start" aria-hidden="true"></div>

  <p>tab1: Fraud Defense (Option A)</p>

  <table>
    <thead>
      <tr><th>Property</th><th>Value</th></tr>
    </thead>
    <tbody>
      <tr><td><code>FRAUD_DEFENSE_PROJECT_ID</code></td><td>Google Cloud Project ID</td></tr>
      <tr><td><code>FRAUD_DEFENSE_API_KEY</code></td><td>API key restricted to the reCAPTCHA Enterprise API</td></tr>
      <tr><td><code>FRAUD_DEFENSE_SITE_KEY</code></td><td>Key ID (the same public site key of Step 6)</td></tr>
    </tbody>
  </table>

  <p>tab2: Fraud Defense (Option B)</p>

  <table>
    <thead>
      <tr><th>Property</th><th>Value</th></tr>
    </thead>
    <tbody>
      <tr><td><code>FRAUD_DEFENSE_SECRET_KEY</code></td><td>Legacy secret key (the old <code>RECAPTCHA_SECRET_KEY</code> is also accepted)</td></tr>
    </tbody>
  </table>

  <p>tab3: Cloudflare Turnstile</p>

  <table>
    <thead>
      <tr><th>Property</th><th>Value</th></tr>
    </thead>
    <tbody>
      <tr><td><code>TURNSTILE_SECRET_KEY</code></td><td>Turnstile Secret Key</td></tr>
    </tbody>
  </table>

  ${raw("<!-- endtabs -->")}
<div class="tabs-end" aria-hidden="true"></div>

  <p>If the script has properties of both providers, also add <code>CAPTCHA_PROVIDER</code> with
    <code>fraud_defense</code> or <code>turnstile</code>. If Option A and Option B are both set, Option A is used.</p>

  <h2>Step 5 — Authorize and deploy as a Web app</h2>

  <ol>
    <li>In the editor toolbar select the function <code>testConfiguration</code> and click <strong>Run</strong>.
      Click <strong>Review permissions</strong>, choose your account, then <strong>Advanced</strong> ›
      <strong>Go to <project> (unsafe)</strong> › <strong>Allow</strong> (it is your own script).
      The <em>Execution log</em> must end with <code>Everything looks fine</code>; otherwise fix what it lists.</li>
    <li>Click <strong>Deploy</strong> › <strong>New deployment</strong> › gear icon › <strong>Web app</strong>:
      <ul>
        <li><strong>Execute as:</strong> <code>Me</code>;</li>
        <li><strong>Who has access:</strong> <code>Anyone</code>.</li>
      </ul>
    </li>
    <li>Click <strong>Deploy</strong> and copy the <strong>Web app URL</strong> (it ends with <code>/exec</code>).</li>
    <li>Open this URL in the browser. You must see something like
      <code>${'{"result":"ok","service":"rawfeed-contact","provider":"turnstile"}'}</code>.</li>
  </ol>

  <blockquote>
    <p><strong>Changed the script?</strong> Go to <strong>Deploy</strong> › <strong>Manage deployments</strong> ›
      pencil icon › <strong>Version: New version</strong> › <strong>Deploy</strong>. The URL stays the same.
      <em>New deployment</em> creates a new URL, which you would have to update in your site. Changes to Script Properties
      do not need a new deployment.</p>
  </blockquote>

  <h2>Step 6 — Configure the theme</h2>

  <p>Edit <code>src/_data/integrations.yaml</code> of your site:</p>

  <div class="tabs-start" aria-hidden="true"></div>

  <p>tab1: Google Cloud Fraud Defense</p>

  ${raw(highlightBlock(samples[0], 'yaml', true))}

  <p>tab2: Cloudflare Turnstile</p>

  ${raw(highlightBlock(samples[1], 'yaml', true))}

  ${raw("<!-- endtabs -->")}
<div class="tabs-end" aria-hidden="true"></div>

  <p>Keep the other keys of <code>services</code> (<code>csp</code>, <code>site_verification</code>, <code>analytics</code>, ...) as they are.
    The theme adds the domains of the chosen provider to the Content-Security-Policy by itself.
    Rebuild the site (or restart <code>npm run serve</code>) and reload this page: the form appears in place of this tutorial.</p>

  <h2>Step 7 — Test and troubleshoot</h2>

  <ol>
    <li>Send a test message (at least <code>${or(v.contact.message.characters.min, 50)}</code> characters).</li>
    <li>If it fails, open the browser console (<kbd>F12</kbd>): the line <code>[contact] Apps Script error: <code> <message></code>
      shows the reason. The Apps Script <strong>Executions</strong> page shows the same errors.</li>
  </ol>

  <table>
    <thead>
      <tr><th>Message</th><th>What to do</th></tr>
    </thead>
    <tbody>
      <tr><td><code>No captcha configured in Script Properties.</code></td><td>Add the properties of Step 4.</td></tr>
      <tr><td><code>Both providers are configured...</code></td><td>Add <code>CAPTCHA_PROVIDER</code> to the Script Properties.</td></tr>
      <tr><td><code>Provider mismatch...</code></td><td><code>provider</code> in <code>src/_data/integrations.yaml</code> and the Script Properties point to different providers.</td></tr>
      <tr><td><code>...validation failed (invalid-input-secret)</code></td><td>Wrong secret key in the Script Properties.</td></tr>
      <tr><td><code>...(timeout-or-duplicate)</code></td><td>The token expired or was reused: reload the page and send again.</td></tr>
      <tr><td><code>Fraud Defense API error (HTTP 400/403)</code></td><td>Check <code>FRAUD_DEFENSE_PROJECT_ID</code>, that the reCAPTCHA Enterprise API is enabled and that the API key is allowed to use it.</td></tr>
      <tr><td><code>Fraud Defense token invalid (...)</code></td><td><code>FRAUD_DEFENSE_SITE_KEY</code> differs from <code>site_key</code> in <code>src/_data/integrations.yaml</code>, or the domain is not in the key's domain list.</td></tr>
      <tr><td><code>...action mismatch</code></td><td>Use the same <code>action</code> in <code>src/_data/integrations.yaml</code> and <code>EXPECTED_ACTION</code> in the script.</td></tr>
      <tr><td><code>...hostname not allowed</code></td><td>Add the domain to <code>ALLOWED_HOSTNAMES</code>.</td></tr>
      <tr><td><code>Fraud Defense score too low</code></td><td>New keys may return low scores during the first days. Lower <code>MIN_SCORE</code> or use a <em>Checkbox</em> key.</td></tr>
      <tr><td><code>Daily e-mail quota reached.</code></td><td><code>MailApp</code> sends up to 100 e-mails per day on free Google accounts (1,500 on Google Workspace).</td></tr>
      <tr><td><code>Please wait ... seconds...</code></td><td>Rate limit working: the same e-mail address sent a message moments ago.</td></tr>
      <tr><td>No message and <code>Failed to fetch</code> in the console</td><td>The URL is not the <code>/exec</code> one, <em>Who has access</em> is not <code>Anyone</code>, or the script was edited without a new version (Step 5).</td></tr>
      <tr><td><code>Refused to load ... Content Security Policy</code></td><td>If you edited <code>services.csp</code>, keep <code>https://script.google.com</code> and <code>https://script.googleusercontent.com</code> in <code>connect-src</code>.</td></tr>
    </tbody>
  </table>

</div>
`;
}


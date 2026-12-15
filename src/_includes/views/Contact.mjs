import ContactGuide from './ContactGuide.mjs';
import { captcha } from '../../integrations.mjs';
import { boxClasses, or, view } from '../../view.mjs';
import { html, raw, attr } from "../../lib/rendering/html.mjs";

export default function Contact(props) {
  const { page, content } = props;
  const v = view(page);
  const { contact } = v;
  const form = captcha(v.head);
  const scripts = {
    score: 'https://www.google.com/recaptcha/enterprise.js?render=' + encodeURIComponent(form.siteKey).replaceAll('%20', '+'),
    checkbox: 'https://www.google.com/recaptcha/enterprise.js',
    legacy: 'https://www.google.com/recaptcha/api.js',
    widget: 'https://challenges.cloudflare.com/turnstile/v0/api.js',
  };
  return html`
${form.enabled ? html`
  <script${attr("src", scripts[form.type])}${attr("async", true)}${attr("defer", true)}></script>

  <div id="contact"${attr("class", ['contact', ...boxClasses(v.settings)])}>

    <div class="modal fade" id="contactMessageModal" tabindex="-1" aria-labelledby="contactMessageModalLabel" aria-hidden="true" data-bs-backdrop="static" data-bs-keyboard="false">
      <div class="modal-dialog">
        <div class="modal-content">
          <div class="modal-header">
            <h5 class="modal-title" id="contactMessageModalLabel"></h5>
            <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
          </div>
          <div class="modal-body"></div>
        </div>
      </div>
    </div>

    <div class="row">
      <span class="contact-title">
        <strong>[ ${raw(String(page.title ?? '').toLowerCase())} ]</strong>
      </span>
      <form id="contactForm" class="mt-4 contact-form" method="post">
        <div class="mb-3">
          <input id="inputName" name="name" type="text"${attr("placeholder", or(contact.name.placeholder, 'First and last name'))} class="form-control contact-form__name"${attr("required", true)}>
        </div>
        <div class="mb-3">
          <input id="inputEmail" name="email" type="email"${attr("placeholder", or(contact.email.placeholder, 'Your best email address'))} class="form-control contact-form__email" aria-describedby="emailHelp"${attr("required", true)}>
          <div id="emailHelp" class="form-text contact-form__help">${raw(or(contact.email.help, "We'll never share your email with anyone else."))}</div>
        </div>
        <textarea id="textMessage" name="message" class="form-control contact-form__message"${attr("placeholder", or(contact.message.placeholder, 'Write your message here'))} style="min-height: 150px"${attr("required", true)}></textarea>
        <small style="display: block; font-size: 8pt; opacity: .6">${raw(contact.message.characters.warning.content)}</small>
        ${(form.type === 'checkbox' || form.type === 'legacy') && html`
          ${raw("<!-- TODO: Make reCAPTCHA change themes instantly -->")}
          <div id="g-recaptcha" class="g-recaptcha contact-form__captcha"${attr("data-sitekey", form.siteKey)}${attr("data-action", form.type === 'checkbox' ? form.action : undefined)}></div>
        `}
        ${form.type === 'widget' && (
          html`<div id="cf-turnstile" class="cf-turnstile contact-form__captcha"${attr("data-sitekey", form.siteKey)}${attr("data-action", form.action)}${attr("data-theme", form.theme)}></div>`
        )}
        ${form.type === 'score' && (
          html`<small class="contact-form__captcha-notice">${raw(or(contact.captcha.notice, 'This form is protected by Google Cloud Fraud Defense (reCAPTCHA).'))}</small>`
        )}
        <div class="d-flex justify-content-end mb-5">
          <button id="submitButton" type="submit" class="text-link contact-form__submit">${raw(or(contact.button.text, 'Send!'))}</button>
        </div>
      </form>
    </div>
    <div class="row">
      <div class="contact-content markdown-content">${raw(content)}</div>
    </div>
  </div>
` : ContactGuide({ "page": page })}
`;
}


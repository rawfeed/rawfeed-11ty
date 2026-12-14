import { markdown, relative } from '../../site.mjs';
import { boxClasses, view } from '../../view.mjs';
import { html, raw, attr } from "../../lib/rendering/html.mjs";

export default function Donate(props) {
  const { page, content } = props;
  const v = view(page);
  const { donate } = v;
  const services = (donate.services || []).map(service => {
    const key = String(service.name ?? '').toLowerCase();
    return { ...service, key, copyable: key === 'pix' || key.includes('bitcoin') };
  });
  return html`
<div id="donation"${attr("class", ['donation', 'py-5', ...boxClasses(v.settings)])}>
  <div class="container">
    ${(donate.title || donate.description) && (
      html`<div class="row justify-content-center mb-5">
        <div class="col-lg-8 text-center">
          <h1 class="display-5 fw-bold mb-3 donation__title">${raw(donate.title)}</h1>
          <p class="mb-0 donation__description">${raw(donate.description)}</p>
        </div>
      </div>`
    )}

    <div class="row mt-5">
      <div class="col donation__content markdown-content">${raw(content)}</div>
    </div>

    <div class="donation-list d-flex flex-column gap-4">
      ${services.map(service => (
        html`<div class="donation__box">
          <div class="row align-items-center g-4">
            ${raw("<!-- LOGO -->")}
            <div class="col-md-2 col-12 text-center">
              <img${attr("src", relative(service.logo))} loading="lazy" decoding="async" class="img-fluid donation__logo"${attr("alt", service.name)}>
            </div>

            ${raw("<!-- INFO -->")}
            <div class="col-md-7 col-12">
              <h2 class="mb-2 text-capitalize donation__service__name">${raw(service.name)}</h2>
              <p class="mb-4 donation__service__description">${raw(markdown(service.description))}</p>
              ${!service.copyable && (
                html`<div class="row">
                  <div class="col">
                    <a class="fw-bold donation__btn"${attr("href", service.address ?? '')} target="_blank" rel="noopener">Open</a>
                  </div>
                </div>`
              )}
            </div>

            ${raw("<!-- QR CODE -->")}
            <div class="col-md-3 col-12 text-center">
              ${service.qrcode && (
                html`<img${attr("src", relative(service.qrcode))} loading="lazy" decoding="async" class="img-fluid clickable-qr donation__qr"${attr("alt", 'QR ' + service.name)} data-bs-toggle="modal" data-bs-target="#qrModal"${attr("data-qr", relative(service.qrcode))}>`
              )}
            </div>
          </div>

          <div class="row">
            <div class="col-12 mt-4 donation__offset_input">
              ${service.copyable && (
                html`<div class="row">
                  <div class="input-group">
                    <span class="input-group-text donation__input__label">${raw(service.key.includes('pix') ? donate.input.label.key : donate.input.label.address)}</span>
                    <input type="text" class="form-control donation__address"${attr("value", service.address ?? '')}${attr("readonly", true)}>
                    <button class="fw-bold donation__btn donation__btn--copy"${attr("data-copy", service.address ?? '')}>${raw(donate.copy_button.text)}</button>
                  </div>
                </div>`
              )}
            </div>
          </div>
        </div>`
      ))}
    </div>
  </div>
</div>

${raw("<!-- QR Modal -->")}
<div class="modal fade" id="qrModal" tabindex="-1">
  <div class="modal-dialog modal-dialog-centered modal-lg">
    <div class="modal-content bg-transparent border-0 text-center">
      <img id="qrModalImg" class="img-fluid rounded shadow" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="" decoding="async">
    </div>
  </div>
</div>
`;
}


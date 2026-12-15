import Footer from '../components/common/Footer.mjs';
import Head from '../components/common/Head.mjs';
import Navbar from '../components/navigation/Navbar.mjs';
import { markdown, relative, site } from '../../site.mjs';
import { boxClasses, has, or, view } from '../../view.mjs';
import { html, raw, attr } from "../../lib/rendering/html.mjs";

export default function Resume(props) {
  // The resume: a whole document, with the navbar. Data in src/_data/screen/resume.yaml.

  const { page } = props;
  const v = view(page);
  const { resume, settings } = v;
  const screen = site.rawfeed_i18n.screen[page.lang_code] || site.data.screen;
  const text = value => String(value ?? '');
  return html`<!doctype html>
<html id="top"${attr("lang", v.htmlLang)} data-theme="light">
  ${Head({ "page": page })}
  <body class="resume-page">
    <div class="container-fluid">
      ${Navbar({ "page": page })}

      ${resume.full_name === 'John A. Doe' && (
        html`<p class="resume-notice">Sample résumé. Edit <strong>src/_data/screen/resume.yaml</strong> with your information.</p>`
      )}

      <main${attr("class", ['resume', ...boxClasses(settings)])}${attr("style", `--resume-width: ${or(settings.width, '860')}px`)}>
        <div id="print-this" class="resume-content">
          <header class="resume-header">
            <h1 class="resume-content__name">${raw(text(resume.full_name))}</h1>
            ${has(resume.buttons?.print?.enable) && (
              html`<button type="button" id="btn-print" class="resume-header__btn-print">${raw(text(resume.buttons.print.text))}</button>`
            )}
          </header>
          <div class="resume-columns">
            <div class="resume-content__sidebar">
              ${has(resume?.photo?.space) ? html`
                <div class="photo"></div>
              ` : null}
              ${has(resume?.sidebar?.contact?.enable) ? html`
                <section class="section resume-contact">
                  <h2 class="section-title">${raw(text(resume?.sidebar?.contact?.caption))}</h2>
                  ${(resume?.sidebar?.contact?.items || []).map((item, index, all) => html`
                    <div${attr("class", ["section-item", item?.classes].filter(Boolean).join(" "))}>
                      ${has(item?.key) ? html`
                        <span class="section-item__title">${raw(text(item?.key))}</span>
                      ` : null}
                      ${has(item?.link) ? html`
                        <a${attr("href", /^[^\s:/@]+@[^\s:/@]+$/.test(item.link) ? `mailto:${item.link}` : item.link)}${attr("target", /^[^\s:/@]+@[^\s:/@]+$/.test(item.link) || /^mailto:/i.test(item.link) ? null : "_blank")} rel="noopener noreferrer">${raw(text(item?.value))}</a>
                      ` : html`
                        ${raw(text(item?.value))}
                      `}
                    </div>
                  `)}
                </section>
              ` : null}
              ${has(resume?.sidebar?.personal_details?.enable) ? html`
                <section class="section personal_details">
                  <h2 class="section-title">${raw(text(resume?.sidebar?.personal_details?.caption))}</h2>
                  ${(resume?.sidebar?.personal_details?.items || []).map((item, index, all) => html`
                    <div class="section-item">
                      ${has(item?.title) ? html`
                        <span class="section-item__title">${raw(text(item?.title))}</span>
                      ` : null}
                      ${raw(text(item?.value))}
                    </div>
                  `)}
                </section>
              ` : null}
              ${has(resume?.sidebar?.languages?.enable) ? html`
                <section class="section languages">
                  <h2 class="section-title">${raw(text(resume?.sidebar?.languages?.caption))}</h2>
                  ${(resume?.sidebar?.languages?.names || []).map((lang, index, all) => html`
                    <div class="section-item">${raw(text(lang.value))}</div>
                  `)}
                </section>
              ` : null}
              ${has(resume?.sidebar?.education?.enable) ? html`
                <section class="section education">
                  <h2 class="section-title">${raw(text(resume?.sidebar?.education?.caption))}</h2>
                  ${(resume?.sidebar?.education?.section || []).map((education, index, all) => html`
                    <div class="section-item">
                      <div class="item degree">
                        ${raw(text(education?.degree))}</div>
                      ${has(education?.link) ? html`
                        <div class="item link">
                          <a${attr("href", education.link)} target="_blank" rel="noopener noreferrer">${raw(text(education?.university))}</a>
                        </div>
                      ` : html`
                        <div class="item university">${raw(text(education?.university))}</div>
                      `}
                      <span class="item time">${raw(text(education?.time))}</span>
                    </div>
                  `)}
                </section>
              ` : null}
              ${has(resume?.sidebar?.skills?.enable) ? html`
                <section class="section skills">
                  <h2 class="section-title">${raw(text(resume?.sidebar?.skills?.caption))}</h2>
                  ${(resume?.sidebar?.skills?.section || []).map((item, index, all) => html`
                    <div${attr("class", ["section-item", item?.classes].filter(Boolean).join(" "))}>
                      <div class="group">
                        ${raw(text(item?.group))}:</div>
                      <div class="tools">
                        ${(item?.tools || []).map((tool, index, all) => html`
                          <span class="tool">${raw(text(tool))}${index < all.length - 1 && ','}</span>
                        `)}
                      </div>
                    </div>
                  `)}
                </section>
              ` : null}
            </div>
            <div class="resume-content__body">
              ${has(resume?.body?.summary?.enable) ? html`
                <section class="section summary">
                  <h2 class="section-title">${raw(text(resume?.body?.summary?.caption))}</h2>
                  <div class="section-content">${raw(markdown(resume?.body?.summary?.content))}</div>
                </section>
              ` : null}
              ${has(resume?.body?.experience?.enable) ? html`
                <section class="section experience">
                  <h2 class="section-title">${raw(text(resume?.body?.experience?.caption))}</h2>
                  ${(resume?.body?.experience?.section || []).map((exp, index, all) => html`
                    <div class="section-item">
                      <div class="role-company">
                        <span class="role">${raw(text(exp?.role))}</span> —
                        ${has(exp?.link) ? html`
                          <a class="company"${attr("href", exp.link)} target="_blank" rel="noopener noreferrer">${raw(text(exp?.company))}</a>
                        ` : html`
                          <span class="company">${raw(text(exp?.company))}</span>
                        `}
                        <span class="time">${raw(text(exp?.time))}</span>
                        ${has(exp?.description) ? html`
                          <div class="description">${raw(text(exp?.description))}</div>
                        ` : null}
                      </div>
                      <div class="details">${raw(markdown(exp?.details))}</div>
                    </div>
                  `)}
                </section>
              ` : null}
              ${has(resume?.body?.certificates?.enable) ? html`
                <section class="section certificate">
                  <h2 class="section-title">${raw(text(resume?.body?.certificates?.caption))}</h2>
                  ${(resume?.body?.certificates?.section || []).map((cert, index, all) => html`
                    <div class="section-item">
                      <div class="title">
                        ${has(cert?.certificate) ? html`
                          <a${attr("href", cert.certificate)} target="_blank" rel="noopener noreferrer">
                            ${raw(text(cert?.course))}
                            <small>${raw(text(cert?.certificate))}</small>
                          </a>
                        ` : html`
                          <strong>${raw(text(cert?.course))}</strong>
                        `}
                      </div>
                      <div class="period">
                        ${has(cert?.period?.year) ? html`
                          <span class="time">${raw(text(cert?.period?.year))}</span>
                        ` : null}
                        ${has(cert?.period?.hours) ? html`
                           — <span class="hours">${raw(text(cert?.period?.hours))}</span>
                        ` : null}
                      </div>
                      <div class="company">
                        ${has(cert?.company?.site) ? html`
                          <a${attr("href", cert.company.site)} target="_blank" rel="noopener noreferrer">
                            ${raw(text(cert?.company?.name))}
                          </a>
                        ` : html`
                          <span>${raw(text(cert?.company?.name))}</span>
                        `}
                      </div>
                    </div>
                  `)}
                </section>
              ` : null}
              ${has(resume?.body?.publications?.enable) ? html`
                <section class="section publications">
                  <h2 class="section-title">${raw(text(resume?.body?.publications?.caption))}</h2>
                  ${(resume?.body?.publications?.section || []).map((pub, index, all) => html`
                    <div class="section-item">
                      <div class="title">
                        <p>
                          ${has(pub?.link) ? html`
                            <a${attr("href", pub.link)} target="_blank" rel="noopener noreferrer">
                              ${raw(text(pub?.title))}
                              <small>${raw(text(pub?.link))}</small>
                            </a>
                          ` : html`
                            <span>${raw(text(pub?.title))}</span>
                          `}
                        </p>
                      </div>
                      <div class="authors">
                        <p>${raw(text(pub?.authors))}</p>
                      </div>
                      <div class="conference">
                        <p>${raw(text(pub?.conference))}</p>
                      </div>
                    </div>
                  `)}
                </section>
              ` : null}
              ${has(resume?.body?.projects?.enable) ? html`
                <section class="section projects">
                  <h2 class="section-title">${raw(text(resume?.body?.projects?.caption))}</h2>
                  ${(resume?.body?.projects?.section || []).map((proj, index, all) => html`
                    <div class="section-item">
                      <div class="title">
                        <p>
                          ${has(proj?.link) ? html`
                            <a${attr("href", proj.link)} target="_blank" rel="noopener noreferrer">
                              ${raw(text(proj?.title))}
                              <small>${raw(text(proj?.link))}</small>
                            </a>
                          ` : html`
                            <span>${raw(text(proj?.title))}</span>
                          `}
                        </p>
                      </div>
                      <div class="details">${raw(markdown(proj?.details))}</div>
                    </div>
                  `)}
                </section>
              ` : null}
              ${has(resume?.body?.volunteering?.enable) ? html`
                <section class="section volunteering">
                  <h2 class="section-title">${raw(text(resume?.body?.volunteering?.caption))}</h2>
                  ${(resume?.body?.volunteering?.section || []).map((vol, index, all) => html`
                    <div class="section-item">
                      <div class="role-company">
                        <span class="role">${raw(text(vol?.role))}</span> —
                        ${has(vol?.link) ? html`
                          <a class="company"${attr("href", vol.link)} target="_blank" rel="noopener noreferrer">${raw(text(vol?.company))}</a>
                        ` : html`
                          <span class="company">${raw(text(vol?.company))}</span>
                        `}
                        <span class="time">${raw(text(vol?.time))}</span>
                      </div>
                      <div class="details">${raw(markdown(vol?.details))}</div>
                    </div>
                  `)}
                </section>
              ` : null}
              ${has(resume?.body?.markdown?.enable) ? html`
                <section class="section markdown">
                  <h2 class="section-title">${raw(text(resume?.body?.markdown?.caption))}</h2>
                  <div class="section-content">${raw(markdown(resume?.body?.markdown?.content))}</div>
                </section>
              ` : null}
            </div>
          </div>
        </div>
      </main>
    </div>

    ${Footer({ "screen": screen })}
    <script${attr("src", relative('/assets/vendors/bootstrap-5.2.3/js/bootstrap.bundle.min.js'))}></script>
    <script${attr("src", relative('/assets/js/default.js'))}></script>
    ${has(resume.buttons?.print?.enable) && html`<script${attr("src", relative('/assets/js/resume.js'))}${attr("defer", true)}></script>`}
  </body>
</html>
`;
}


import { markdown, site } from '../../site.mjs';
import { has, or, view } from '../../view.mjs';
import { html, raw, attr } from "../../lib/rendering/html.mjs";

export default function Home(props) {
  const { page, content } = props;
  const v = view(page);
  const { home, socials, settings } = v;
  const { terminal } = home;
  const terminalMode = has(site.data.screen.home.home.terminal.enable) && page.url === v.homePath;
  const host = terminalMode ? `${terminal.user}@${terminal.hostname}` : '';
  const about = terminalMode ? content + markdown(socials.description?.terminal?.about?.description) : '';
  const links = socials.links || [];
  const commands = ['about', 'socials', 'date', 'help'];
  const maximize = terminalMode && or(terminal.maximize, 'Maximize terminal');
  const text = content + markdown(socials.description?.text);
  const row = page.url === v.homePath && socials.enable;
  return html`
${terminalMode && (
  html`<section class="home home-terminal">
    <div class="section-label">
      <strong id="terminal-label">${or(terminal.label, '/dev/tty — terminal')}</strong>
      <span>${host}</span>
    </div>
    <div id="terminal" class="terminal">
      <div class="terminal-header">
        <button type="button" class="terminal-header__title terminal-header__max" aria-pressed="false"${attr("data-maximize", maximize)}${attr("data-restore", or(terminal.restore, 'Restore terminal size'))}${attr("title", maximize)}>${host}: ~</button>
        <button type="button" class="terminal-clear">[ ${or(terminal.clear, 'clear')} ]</button>
      </div>

      <div id="screen" class="terminal-screen" role="region" aria-labelledby="terminal-label" tabindex="0">
        <div class="terminal-history" role="log"></div>
        <form class="inputline">
          <label class="prompt" for="terminal-command">[${host} ~]${terminal.signal}</label>
          <span class="terminal-input-wrap">
            <input id="terminal-command" class="input" type="text" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false"${attr("placeholder", terminal.welcome ?? '')}${attr("aria-label", or(terminal.input_label, 'Terminal command'))}>
          </span>
        </form>
      </div>
      <div class="terminal-foot">
        <span>${or(terminal.status, 'tty ready · UTF-8')}</span>
        <span>${or(terminal.keys, '↑ ↓ history · Esc clear')}</span>
      </div>
    </div>
    <div class="command-menu">
      <span>${or(terminal.shortcuts_label, 'commands:')}</span>
      ${commands.map(command => html`<button type="button" class="text-link"${attr("data-cmd", command)}>${command}</button>`)}
      <span class="hint">${or(terminal.shortcuts_hint, 'type a command or follow the links.')}</span>
    </div>

    <template id="home-content">${raw(about)}</template>
    ${links.length > 0 && (
      html`<template id="terminal-screen--socials">
        ${links.map((item, index) => html`
          <a class="socials-link"${attr("title", item.title)}${attr("href", item.url)} target="_blank" rel="noopener noreferrer">${item.title}</a>
          ${index < links.length - 1 && html`${' '}<strong class="separator">${settings.separator}</strong>${' '}`}
        `)}
      </template>`
    )}
  </section>`
)}
${terminalMode && html`${raw("<noscript>")}`}
<div class="home home-text">
  <div${attr("class", page.text_center ? 'text-center' : undefined)}>${raw(text)}</div>
  ${row && (
    html`<div class="container socials">
      <div class="row">
        <div${attr("class", ['col-sm', 'd-flex', 'p-0', page.text_center ? 'justify-content-center' : 'justify-content-start'])}>
          ${links.map(item => html`
            <a class="socials-link"${attr("title", item.title)}${attr("href", item.url)} target="_blank" rel="noopener noreferrer">${item.title}</a><strong class="separator">${raw(settings.separator)}</strong>
          `)}
        </div>
      </div>
    </div>`
  )}
</div>
${terminalMode && html`${raw("</noscript>")}`}
`;
}


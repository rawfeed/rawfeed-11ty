import { or, view } from '../../../view.mjs';
import { html, attr } from "../../../lib/rendering/html.mjs";

export default function SearchPanel(props) {
  const { page } = props;
  const { search } = view(page).blog;
  return html`
${search.enable && (
  html`<div id="blog-search" class="blog-search"${attr("hidden", true)}>
    <div class="blog-search__wrap">
      <input id="blog-search__input" type="search" class="blog-search__input"${attr("placeholder", search.placeholder ?? '')}${attr("aria-label", search.placeholder ?? '')}>
      <a id="blog-search__btn-clean" class="blog-search__btn-clean text-link" href="#blog-search__input">${search.button_clean.text}</a>
    </div>

    <div role="status">
      <span id="blog-search__loading"${attr("hidden", true)}>${or(search.loading, 'Loading search index…')}</span>
      <span id="blog-search__error"${attr("hidden", true)}>${or(search.load_error, 'Search is temporarily unavailable.')}</span>
    </div>
    <button type="button" id="blog-search__retry" class="text-link"${attr("hidden", true)}>${or(search.retry, 'Try again')}</button>

    <div id="blog-search__results-wrap"${attr("hidden", true)}>
      <h2 class="blog-subtitle" aria-live="polite"></h2>
      <p id="blog-search__no-results"${attr("hidden", true)}>${or(search.no_results, 'No results found')}</p>
      <ul id="blog-search__results" class="blog-list"></ul>
    </div>
  </div>`
)}
`;
}


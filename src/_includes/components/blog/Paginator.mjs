import { site } from '../../../site.mjs';
import { view } from '../../../view.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function Paginator(props) {
  const { page } = props;
  const { pagination } = view(page).blog;
  const paginator = page.paginator;
  const show = page.pagination?.enabled === true && site.pagination?.enabled === true && paginator?.total_pages > 1;
  const href = path => (site.url ?? '') + (site.baseurl ?? '') + path;
  return html`
${show && (
  html`<nav>
    <ul class="pagination justify-content-center blog-pagination">
      ${paginator.previous_page && (
        html`<li class="page-item">
          <a class="page-link blog-pagination__newer"${attr("href", href(paginator.previous_page_path))}>← ${raw(pagination.newer_text)}</a>
        </li>`
      )}
      <li class="page-item">
        <span class="page-link blog-pagination__counter"> [ ${raw(`${pagination.counter[0]} ${paginator.page} ${pagination.counter[1]} ${paginator.total_pages}`)} ] </span>
      </li>
      ${paginator.next_page && (
        html`<li class="page-item">
          <a class="page-link blog-pagination__older"${attr("href", href(paginator.next_page_path))}>${raw(pagination.older_text)} →</a>
        </li>`
      )}
    </ul>
  </nav>`
)}
`;
}


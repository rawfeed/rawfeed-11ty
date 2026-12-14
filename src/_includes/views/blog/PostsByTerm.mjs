import PostItem from '../../components/blog/PostItem.mjs';
import { boxClasses, or, view } from '../../../view.mjs';
import { html, attr, attrs } from "../../../lib/rendering/html.mjs";

export default function PostsByTerm(props) {
  // The posts of one tag (layout blog/posts_by_tag) or one category (blog/posts_by_category).

  const { page } = props;
  const v = view(page);
  const { blog } = v;
  const perPage = Number(or(blog.tags.per_page, 0)) || 0;
  const paging = perPage > 0 ? {
    'data-per-page': String(perPage),
    'data-newer': blog.pagination.newer_text ?? '',
    'data-older': blog.pagination.older_text ?? '',
    'data-counter-page': blog.pagination.counter[0] ?? '',
    'data-counter-of': blog.pagination.counter[1] ?? '',
  } : {};
  return html`
<div${attr("class", ['container', 'posts_by_tag', ...boxClasses(v.settings)])}>
  <div class="row">
    <h1 class="posts_by_tag__title">[ ${page.title} <small>(${page.posts.length})</small> ]</h1>

    <ul class="blog-list posts_by_tag__list"${attrs(paging)}>
      ${page.posts.map(post => (
        PostItem({ "page": page, "post": post, "itemClass": "posts_by_tag__list__item", "linkClass": "posts_by_tag__list__link" })
      ))}
    </ul>
  </div>
</div>
`;
}


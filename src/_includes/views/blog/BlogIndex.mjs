import Paginator from '../../components/blog/Paginator.mjs';
import PostItem from '../../components/blog/PostItem.mjs';
import { site } from '../../../site.mjs';
import { boxClasses, or, view } from '../../../view.mjs';
import { html, attr } from "../../../lib/rendering/html.mjs";

export default function BlogIndex(props) {
  const { page } = props;
  const v = view(page);
  const { blog } = v;
  // With several languages, only the posts of this page's language are listed.
  const langPosts = v.multilang ? site.posts.filter(post => post.lang_code === v.lang) : site.posts;
  const paginated = page.pagination?.enabled === true && site.pagination?.enabled === true;
  const count = paginated ? page.paginator.total_posts : langPosts.length;
  const posts = paginated ? page.paginator.posts : langPosts;
  return html`
<div id="blog"${attr("class", ['blog', ...boxClasses(v.settings)])}>
  <div id="posts">
    <h2 class="blog-subtitle">[ ${or(blog.subtitle, 'posts')}: ${count} ]</h2>
    ${langPosts.length > 0 && (
      html`<ul class="blog-list">
        ${posts.map(post => (
          PostItem({ "page": page, "post": post })
        ))}
      </ul>`
    )}
    ${Paginator({ "page": page })}
  </div>
</div>
`;
}


import { localizedDate, relative, slug, tagUrl } from '../../../site.mjs';
import { compare, isoDate, or, view } from '../../../view.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function PostItem(props) {
  // One post of a list: the blog, a tag page, the archive and the categories.
  // src/_data/screen/blog.yaml -> blog.list sets what is shown below the title.

  const { page, post, itemClass, linkClass = 'blog-list__link' } = props;
  const v = view(page);
  const { blog } = v;
  const showDescription = blog.list?.description === true;
  const showTags = blog.list?.tags === true;
  return html`
<li${attr("class", ['blog-list__item', itemClass])}>
  <time class="blog-list__meta"${attr("datetime", isoDate(post.date))}>${localizedDate(post.date, page.lang_code)}</time>
  <div>
    <a${attr("class", linkClass)}${attr("href", relative(post.url))}>${post.title}</a>
    ${post.draft && html`${' '}<span class="draft-badge">[ ${raw(or(blog.draft_badge, 'this is a draft'))} ]</span>`}
    ${showDescription && post.description && html`<p class="blog-list__description">${post.description}</p>`}
    ${showTags && post.tags?.length > 0 && (
      html`<ul class="blog-list__tags"${attr("aria-label", or(blog.post.tags_label, 'tags'))}>
        ${[...post.tags].sort(compare).map((tag, index, tags) => (
          html`<li>
            <a${attr("href", tagUrl(slug(tag), v.lang))}>${tag}</a>
            ${index < tags.length - 1 && html`<strong class="separator" aria-hidden="true">${raw(v.settings.separator)}</strong>`}
          </li>`
        ))}
      </ul>`
    )}
  </div>
</li>
`;
}


import PostItem from '../../components/blog/PostItem.mjs';
import TermIndex from '../../components/blog/TermIndex.mjs';
import { relative, site, slug } from '../../../site.mjs';
import { boxClasses, compare, or, view } from '../../../view.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function BlogArchive(props) {
  // `archive_by: year` lists the posts grouped by year, with the years on top.
  // `archive_by: category` lists the categories; each one has a page of its own with its posts.

  const { page } = props;
  const v = view(page);
  const { archive } = v.blog;
  const own = posts => v.multilang ? posts.filter(post => post.lang_code === v.lang) : posts;
  const byCategory = page.archive_by === 'category';
  
  const title = byCategory ? or(archive?.categories_title, 'categories') : or(archive?.title, 'archive');
  let groups;
  if (byCategory) {
    const codes = v.langList.map(item => item.code.toLowerCase());
    groups = Object.keys(site.categories)
      .filter(name => !codes.includes(name) && own(site.categories[name]).length > 0)
      .sort(compare)
      .map(name => ({ name, id: 'category-' + slug(name), posts: own(site.categories[name]) }));
  } else {
    groups = Object.entries(Object.groupBy(own(site.posts), post => new Date(post.date).getFullYear()))
      .sort(([, a], [, b]) => new Date(b[0].date) - new Date(a[0].date))
      .map(([name, posts]) => ({ name, id: 'year-' + name, posts }));
  }
  return html`
<div${attr("class", ['container', 'archive', ...boxClasses(v.settings)])}>
  ${page.description && (
    html`<div class="row">
      <div class="archive__description"><span>» </span>${page.description}</div>
    </div>`
  )}

  <div class="row">
    <h1 class="archive__title">[ ${raw(title)} ]</h1>
    ${groups.length === 0 && html`<p>${raw(or(archive?.empty, 'No posts yet.'))}</p>`}
    ${TermIndex({ "label": title, "variant": byCategory ? 'tree' : undefined, "items": groups.map(group => ({
      name: group.name,
      href: byCategory ? relative(page.url + slug(group.name) + '/') : '#' + group.id,
      count: group.posts.length,
    })) })}
    ${!byCategory && (
      html`<div class="archive__tree">
        ${groups.map(group => (
          html`<section class="archive__year">
            <h2 class="archive__group"${attr("id", group.id)}>${group.name} <small>(${group.posts.length})</small></h2>
            <ul class="blog-list archive__list">
              ${group.posts.map(post => (
                PostItem({ "page": page, "post": post })
              ))}
            </ul>
          </section>`
        ))}
      </div>`
    )}
  </div>
</div>
`;
}


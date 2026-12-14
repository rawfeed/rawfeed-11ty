import Comments from '../../components/blog/Comments.mjs';
import { localizedDate, readingTime, relative, site, slug, tagUrl } from '../../../site.mjs';
import { boxClasses, compare, isoDate, or, view } from '../../../view.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function BlogPost(props) {
  const { page, content } = props;
  const v = view(page);
  const { blog, settings } = v;
  const post = blog.post;
  const date = value => localizedDate(value, page.lang_code);
  const tags = [...(page.tags || [])].sort(compare);
  
  // Posts sharing more tags come first; posts with the same number are listed newest first.
  let related = [];
  if (post.related_posts.enable) {
    const found = (page.tags || [])
      .flatMap(tag => (site.tags[tag] || []).filter(item => !v.multilang || item.lang_code === v.lang))
      .filter(item => item.url !== page.url)
      .sort((a, b) => compare(a.date, b.date))
      .reverse();
    related = Object.values(Object.groupBy(found, item => item.url))
      .sort((a, b) => b.length - a.length)
      .slice(0, 5)
      .map(group => group[0]);
  }
  return html`
<article id="post"${attr("class", ['post', ...boxClasses(settings)])}${attr("itemscope", true)} itemtype="http://schema.org/BlogPosting">
  <div class="row">

    <header class="post-header">
      <h1 class="post-title p-name" itemprop="name headline"><span class="post-title__mark" aria-hidden="true">»</span><span>${page.title}</span></h1>

      <div class="post-meta">
        <div class="post-meta__item">
          <span class="post-meta__label">${raw(or(post.date_label, 'published on'))}</span>
          <time class="post-meta__value dt-published"${attr("datetime", isoDate(page.date))} itemprop="datePublished">${date(page.date)}</time>
        </div>
        ${page.author && (
          html`<div class="post-meta__item" itemprop="author"${attr("itemscope", true)} itemtype="http://schema.org/Person">
            <span class="post-meta__label">${raw(or(post.author, 'author'))}</span>
            <span class="post-meta__value p-author h-card" itemprop="name">${page.author}</span>
          </div>`
        )}
        ${post.reading_time.enable && (
          html`<div class="post-reading_time">[ ${raw(readingTime(page.content, page.lang_code))} ]</div>`
        )}
      </div>

    </header>

    <div class="post-content e-content markdown-content" itemprop="articleBody">${raw(content)}</div>

    ${(page.update_date || tags.length > 0) && (
      html`<footer class="post-footer">
        <div class="post-meta">
          ${page.update_date && (
            html`<div class="post-meta__item">
              <span class="post-meta__label">${raw(or(post.updated_on, 'Post updated on'))}</span>
              <time class="post-meta__value dt-modified"${attr("datetime", isoDate(page.update_date))} itemprop="dateModified">${date(page.update_date)}</time>
            </div>`
          )}
          ${tags.length > 0 && (
            html`<div class="post-meta__item post-footer__tags">
              <span class="post-meta__label">${raw(or(post.tags_label, 'tags'))}</span>
              <ul class="post-tags">
                ${tags.map(tag => (
                  html`<li class="post-tags__item">
                    <a class="post-tags__link p-category"${attr("href", tagUrl(slug(tag), v.lang))}><span class="post-tags__hash" aria-hidden="true">#</span>${tag}</a>
                  </li>`
                ))}
              </ul>
            </div>`
          )}
        </div>
      </footer>`
    )}

  </div>

  <div class="post-end"><span>//// ${raw(or(post.end_of_post, 'end of post'))} ////</span></div>

  ${raw("<!-- Comments -->")}
  ${Comments({ "page": page })}
  ${raw("<!-- Comments -->")}

  ${related.length > 0 && (
    html`<div class="related-posts">
      <h2 class="related-posts-title">[ ${raw(or(post.related_posts.title, 'related posts'))} ]</h2>
      <ul class="related-posts-list">
        ${related.map(item => (
          html`<li class="related-posts-list__item">
            <time class="related-posts-list__meta"${attr("datetime", isoDate(item.date))}>${date(item.date)}</time>
            <span class="related-posts-list__entry">
              <a class="related-posts-list__link"${attr("href", relative(item.url))}>${item.title}</a>
              ${item.draft && html`<span class="draft-badge">[ ${raw(or(blog.draft_badge, 'this is a draft'))} ]</span>`}
            </span>
          </li>`
        ))}
      </ul>
    </div>`
  )}
</article>
`;
}


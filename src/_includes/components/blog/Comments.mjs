import { relative } from '../../../site.mjs';
import { or, production, view } from '../../../view.mjs';
import { html, raw, attr } from "../../../lib/rendering/html.mjs";

export default function Comments(props) {
  // Disqus or Giscus, in production builds only.

  const { page } = props;
  const v = view(page);
  const comments = v.blog.post.comments;
  const visible = page.comments !== false && production();
  const g = comments.giscus || {};
  const configured = value => typeof value === 'string' && Boolean(value.trim());
  const disqus = visible && comments.provider === 'disqus' && configured(comments.disqus?.shortname);
  const giscus = visible && comments.provider === 'giscus' &&
    [g.repo, g.repo_id, g.category_id].every(configured);
  const title = or(comments.title, 'comments');
  return html`
${disqus && (
  html`<div class="row comments">
    <h2 class="comments-title">[ ${raw(title)} ]</h2>
    <div class="comments-content">
      <div id="disqus_thread"></div>
      <script${attr("src", relative(v.jsPath + 'discus.js'))}></script>
      <noscript>Please enable JavaScript to view the${' '}
        <a href="https://disqus.com/?ref_noscript" rel="nofollow">comments powered by Disqus.</a>
      </noscript>
    </div>
  </div>`
)}
${giscus && (
  html`<div id="giscus" class="row comments"${attr("data-theme-light", or(g.theme_light, 'noborder_light'))}${attr("data-theme-dark", or(g.theme_dark, 'noborder_gray'))}>
    <h2 class="comments-title">[ ${raw(title)} ]</h2>
    <div class="row comments-content">
      <script src="https://giscus.app/client.js"${attr("data-repo", g.repo ?? '')}${attr("data-repo-id", g.repo_id ?? '')}${attr("data-repo-category", g.repo_category ?? '')}${attr("data-category-id", g.category_id ?? '')}${attr("data-mapping", or(g.mapping, 'pathname'))} data-strict="0"${attr("data-reactions-enabled", String(or(g.reactions_enabled, 1)))} data-emit-metadata="0" data-input-position="bottom"${attr("data-theme", or(g.theme_light, 'light'))}${attr("data-lang", or(g.lang, 'en'))} crossorigin="anonymous"${attr("async", true)}></script>
    </div>
  </div>`
)}
`;
}


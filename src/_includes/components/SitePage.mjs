import Maintenance from './common/Maintenance.mjs';
import BlogArchive from '../views/blog/BlogArchive.mjs';
import BlogIndex from '../views/blog/BlogIndex.mjs';
import BlogPost from '../views/blog/BlogPost.mjs';
import BlogTags from '../views/blog/BlogTags.mjs';
import Contact from '../views/Contact.mjs';
import Donate from '../views/Donate.mjs';
import Home from '../views/Home.mjs';
import Licenses from '../views/Licenses.mjs';
import PixelPost from '../views/pixels/PixelPost.mjs';
import PixelsIndex from '../views/pixels/PixelsIndex.mjs';
import PostsByTerm from '../views/blog/PostsByTerm.mjs';
import Pub from '../views/Pub.mjs';
import Resume from '../views/Resume.mjs';
import DefaultLayout from '../../_layouts/Default.mjs';
import ErrorLayout from '../../_layouts/Error.mjs';
import PageLayout from '../../_layouts/Page.mjs';
import { renderPage, site } from '../../site.mjs';
import { raw } from "../../lib/rendering/html.mjs";

export default async function SitePage(props) {
  // Picks the component for the `layout` of a page.

  // Inside the default layout (navbar and footer).
  const layouts = {
    'blog/archive': BlogArchive,
    'blog/index': BlogIndex,
    'blog/post': BlogPost,
    'blog/posts_by_category': PostsByTerm,
    'blog/posts_by_tag': PostsByTerm,
    'blog/tags': BlogTags,
    'pixels/index': PixelsIndex,
    'pixels/post': PixelPost,
    contact: Contact,
    donate: Donate,
    home: Home,
    licenses: Licenses,
  };
  // Whole documents.
  const documents = { pub: Pub, resume: Resume };
  
  const { page } = props;
  const content = await renderPage(page);
  const name = page.layout;
  const bare = !name || name === 'none';
  if (!bare && !['default', 'error', 'page'].includes(name) && !layouts[name] && !documents[name]) {
    throw new Error(`Unknown layout "${name}" in ${page.path || page.url}`);
  }
  const screen = site.rawfeed_i18n.screen[page.lang_code] || site.data.screen;
  const maintenance = !bare && screen.maintenance.maintenance.enable === true;
  const Document = documents[name];
  const Layout = layouts[name];
  if (bare) return content;
  if (maintenance) return Maintenance({ page });
  if (Document) return Document({ page });
  const body = Layout ? Layout({ page, content })
    : name === 'error' ? ErrorLayout({ page })
    : name === 'page' ? PageLayout({ page, children: () => raw(content) })
    : content;
  return DefaultLayout({ page, content: String(body) });
}

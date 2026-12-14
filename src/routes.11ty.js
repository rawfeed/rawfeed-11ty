import { load, routes } from './site.mjs';
import SitePage from './_includes/components/SitePage.mjs';

export default class Routes {
  data() {
    return {
      pagination: { data: 'themeRoutes', size: 1, alias: 'route' },
      themeRoutes: [...routes, load('src/404.html')],
      eleventyComputed: {
        permalink: ({ route }) => route.url.endsWith('/') ? route.url + 'index.html' : route.url,
      },
      layout: 'document.liquid',
    };
  }

  async render({ route }) {
    return String(await SitePage({ page: route }));
  }
}

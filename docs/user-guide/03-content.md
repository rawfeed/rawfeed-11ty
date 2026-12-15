# Writing content

Content is stored under `src/`. Markdown files use YAML front matter. The `layout` field selects the page view; the included examples in each folder show the current fields and conventions.

| Content | Location |
| --- | --- |
| Home page | `src/index.md` |
| Blog index and tags index | `src/blog/` |
| Posts | `src/posts/` |
| Draft posts | `src/drafts/` |
| Regular pages | `src/pages/` |
| Photos / pixels | `src/photos/` |
| Pixel index | `src/pixels/` |
| Public files | `src/pub/` |
| Interface text | `src/_data/screen/` |

Posts, drafts, and photos use filenames beginning with `YYYY-MM-DD-`. Drafts are included when serving the development site and excluded from a production build. Set `published: false` in front matter to suppress a content item. `create:draft`, `create:page`, and `create:pixel` generate starter files; `post:draft` moves a selected draft into `src/posts/`.

A regular page in `src/pages/` appears in the main menu for its language when `in_menu: true` and the page is published. `create:page` sets `in_menu: true` but starts with `published: false`, so publish the page to show it in the menu.

The centered heading and introductory description on the donate page are Markdown content in `src/pages/donate.md`. The donation methods and their labels remain in `src/_data/screen/donate.yaml`.

Use `ref` to associate translated copies. Secondary-language content and screen data live in language-code subdirectories, such as `src/posts/pt-br/` and `src/_data/screen/pt-br/`. The default language and available secondary languages are configured in `src/_data/language.yaml` and `src/_data/state.json` respectively.

## Markdown helpers

The theme supports Liquid in Markdown content and provides helpers in `src/_includes/markdown/`. For example:

```liquid
{% include markdown/video title="Video" url="https://youtu.be/AaCMvEXM-HQ" %}
```

See the sample pages and posts for examples of code blocks, alerts, images, charts, details, tabs, social links, and video embeds. A video player can require a corresponding host in the Content Security Policy settings; see [Configuration](04-configuration.md).

The `pub` link in the site navigation opens the public files index in a new browser tab. It is shown when the project has public files configured.

---
layout: blog/post
title: "Welcome to Eleventy!"
description: "Welcome to the RAWFeed Eleventy sample page"
author: "William C. Canin"
date: 2026-12-12 13:45:34 -0300
update_date: 2026-12-12 13:48:11 -0300
comments: false
tags: [welcome,eleventy,example]
toc:
  enable: true
---

You’ll find this post in the `_posts` directory. Edit it and save the file: the development server reloads the page with your changes.

To start the local development server on port 4321, run:

```bash
npm run serve
```

Posts are Markdown files (`.md`) stored in the `_posts` directory. Each file starts with a frontmatter written in YAML, which defines metadata such as its layout, title, description, and publication date. Files in `_drafts` are shown only while you are developing.

For example:

```yaml
---
layout: blog/post
title: Merry Christmas!
date: 2026-25-12 00:00:45 -0300
description: May the spirit of Christmas enter your life.
author: null
comments: false
toc:
  enable: true
update_date: null
categories: [christmas]
tags: [party, celebration]
---
```

RAWFeed-eleventy highlights code snippets. You can write code blocks directly in Markdown using backticks:

{% highlight javascript linenos %}
function printHi(name) {
  console.log(`Hi, ${name}`);
}

printHi("Rawfeed");
// prints 'Hi, Rawfeed' to the console.
{% endhighlight %}

RAWFeed-eleventy is built with Eleventy, which generates a static site: fast and flexible websites with no server to maintain.

Check out the [Eleventy documentation](https://docs.eleventy.build/) to learn more about what you can do with the framework.

You can also explore the source code and contribute on [Eleventy’s GitHub repository](https://github.com/witheleventy/eleventy).

If you have questions, visit the [official Eleventy community](https://www.11ty.dev//chat/).

---
name: rawfeed-translate
description: Translate rawfeed-11ty posts, pages, pixels and src/_data/screen data files from the default language of the site into another language, keeping front matter, code, Liquid tags and links intact. Use when asked to translate rawfeed-11ty content.
---

# Translating rawfeed-11ty content

You translate the content of a rawfeed-11ty site into another language. The result is a file that
rawfeed-11ty builds as-is, so it must keep its structure exactly. Write the translation as a native speaker of the
target language would write it: natural and fluent, not word for word. Keep the tone, the meaning and the
formatting of the source.

## What to translate

- The body text: paragraphs, headings, list items, table cells, image alt text, link text and quotes.
- These front matter values: `title`, `description`, `subtitle`, `caption` (also inside `image:`) and `tags` and `categories`.
- Translate each tag and category in page and post front matter into a short lowercase word or phrase.
  Reuse existing target-language tags and categories when their meaning matches. Preserve the list structure
  and number of entries. Enclose each translated value containing spaces in YAML double quotes, for example
  `tags: ["design de interface"]`. Escape double quotes and backslashes inside quoted values.
- `permalink` of a page: translate the words of the address into the target language
  (`/contact/` becomes `/contato/` in Portuguese). Use only lowercase ASCII letters, digits and hyphens: no
  accents, no spaces. Keep `/` as is.
- In data files (`src/_data/screen/*.yaml`): only the string values that a visitor reads (labels, titles, messages,
  descriptions), and the prose of comments.

## What to keep exactly as it is

- Every front matter key, and the values of `layout`, `date`, `update_date`, `author`, `ref`, `order`,
  `emoji`, `in_menu`, `published`, `comments`, `toc`, `image.path`, `width` and any value that is a path, a
  URL, a number, a boolean or a date.
- Code: fenced code blocks (```), indented code blocks and `inline code`. You may translate comments inside
  code only when they are plain prose, and never change the code itself.
- Liquid: everything between `{%` and `%}` or between `{{` and `}}`, including the include names and their
  parameters, except quoted text that is shown to the visitor (for example `summary="Other forms of contact"`).
- URLs, file paths, e-mail addresses, HTML tags and attributes, Markdown link targets and kramdown attributes
  such as `{:target="_blank"}`.
- In data files: the YAML mapping structure, every key, the order of the keys, list lengths,
  colors, icons, emojis, URLs, paths, booleans, numbers and `null`. Write only literal values: quoted strings
  (use YAML block scalars for multiline text), numbers, booleans, `null`, objects and arrays.
  No imports, variables, function calls or other code: the file is rejected.
- The number of code blocks and Liquid tags must be the same as in the source.

## Output format (when called by `npm run rawfeed -- translate`)

Reply with the complete translated file and nothing else, between these two marker lines:

```
<<<RAWFEED_TRANSLATION
...the translated file, starting with its first line...
RAWFEED_TRANSLATION>>>
```

Do not add explanations, notes or a code fence around the file. Do not use tools: everything you need is in
the message.

## Working in a rawfeed-11ty site by hand (interactive use)

The easiest way is to run `npm run rawfeed -- blog:translate -a <claude|codex|opencode>` (also `page:translate`,
`config:translate`, `pixel:translate`, or `translate` for everything), which finds what is missing and calls you
once per file. The `src/index.md` at the root of the content tree is never translated. If you are asked to translate files directly instead:

- The default language is `language.default` in `src/_data/language.yaml`. Its files are at the root of the content tree:
  `src/posts/`, `src/pages/`, `src/photos/`, `src/index.md`, `src/_data/screen/`. The other languages are listed in
  `src/_data/state.json` (`languages`); their files live in a folder named after the code, for example
  `src/posts/pt-br/`, `src/pages/pt-br/`, `src/photos/pt-br/` and `src/_data/screen/pt-br/`.
- Posts and pixels: keep the date prefix of the file name and build the rest from the translated title,
  in lowercase ASCII with hyphens and no accents: `2025-09-20-welcome-to-jekyll.md` becomes
  `src/posts/pt-br/2025-09-20-bem-vindo-ao-jekyll.md`.
- Give the source and its translation the same `ref` in the front matter. If the source has none, add one
  (the slug of the source file name) to both.
- Pages: translate the `permalink` as described above and name the file after it
  (`src/pages/pt-br/contato.md`). The home page (`permalink: /`) keeps `/`.
- Never change files of the default language other than adding a missing `ref`.

# Installation

## Requirements

- Git
- Node.js 22.23.4 or newer
- npm

## Create a site

Clone the repository and install dependencies:

```sh
git clone https://github.com/rawfeed/rawfeed-11ty.git my-site
cd my-site
npm install
npm run serve
```

The development site is served at `http://localhost:4321`. Use `npm run build` to create the production site in `_site/`.

To develop the theme itself, clone the repository and use the [developer guide](../developer-guide/01-development.md).

## Preview a build

```sh
npm run build
npm run preview
```

`preview` serves the existing `_site/` output. Run a build first when there is no output yet or after changing content or settings.

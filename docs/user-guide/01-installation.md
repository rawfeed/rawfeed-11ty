# Installation

## Requirements

- Git
- Node.js 22.23.4 or newer
- npm

## Create a site

Run the installer from the directory where you want the site created:

```sh
sh -c "$(curl -fsSL https://rawfeed.github.io/install/rawfeed-11ty.sh)"
```

The installer creates the `rawfeed-11ty` directory by default and installs production dependencies. When it finishes, enter the project directory and start the development server:

```sh
cd rawfeed-11ty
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

<!-- markdownlint-disable MD033 -->
<!-- markdownlint-disable MD041 -->

<div align="center">
  <img src="https://raw.githubusercontent.com/rawfeed/rawfeed-brand/refs/heads/main/SVG/rawfeed-mark.svg" alt="RAWFeed" width="150">
  <br>
  <strong>Eleventy</strong>
  <br><br>
  <sub>A minimalist, feature-rich RAWFeed site built with Eleventy.</sub>
  <br><br>
  <a href="https://www.11ty.dev/"><img src="https://img.shields.io/badge/Eleventy-1.0.0-222222" alt="Eleventy 1.0.0"></a>
  <a href="https://nodejs.org/"><img src="https://img.shields.io/badge/Node.js-22.23.4%2B-339933?logo=nodedotjs&logoColor=white" alt="Node.js 22.23.4 or newer"></a>
  <a href="LICENSE-RAWFEED-ASTRO"><img src="https://img.shields.io/badge/License-CC%20BY%204.0-blue" alt="CC BY 4.0"></a>
  <br>
  <a href="https://github.com/rawfeed/rawfeed-11ty/actions/workflows/ci.yml"><img src="https://github.com/rawfeed/rawfeed-11ty/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="https://github.com/rawfeed/rawfeed-11ty/issues"><img src="https://img.shields.io/github/issues/rawfeed/rawfeed-11ty" alt="GitHub issues"></a>
  <a href="https://github.com/rawfeed/rawfeed-11ty/pulls"><img src="https://img.shields.io/github/issues-pr/rawfeed/rawfeed-11ty" alt="GitHub pull requests"></a>
  <br><br>
  <a href="https://rawfeed.github.io/rawfeed-11ty/docs/">Documentation</a>
</div>

## About

RAWFeed Eleventy is a customizable static site for blogs, personal pages, and portfolios. It combines Eleventy's build workflow with RAWFeed's terminal-inspired home page and content tools.

This port is based on [RAWFeed Astro](https://github.com/rawfeed/rawfeed-astro). The port's original material is licensed under [CC BY 4.0](LICENSE-RAWFEED-ASTRO); it requires attribution to RAWFeed, a link to the license, and an indication of changes. Historic material retained from the earlier Eleventy project remains under the [MIT License](LICENSE.txt). `package.json` declares `CC-BY-4.0` for the package.

## Quick start

Requirements: Git, Node.js 22.23.4 or newer, and npm.

```sh
git clone https://github.com/rawfeed/rawfeed-11ty.git my-site
cd my-site
npm install
npm run serve
```

The development site is available at `http://localhost:4321`. Create a production build with `npm run build`; the generated site is written to `_site/`.

## Documentation

See the [RAWFeed-11ty documentation](docs/README.md) for [installation](docs/user-guide/01-installation.md), [commands](docs/user-guide/02-commands.md), [content](docs/user-guide/03-content.md), [configuration and migration](docs/user-guide/04-configuration.md), [deployment](docs/user-guide/05-deployment.md), [development](docs/developer-guide/01-development.md), and [testing](docs/developer-guide/02-testing.md).

## License

See [LICENSE-RAWFEED-ASTRO](LICENSE-RAWFEED-ASTRO) for the port license and [LICENSE.txt](LICENSE.txt) for the historic Eleventy MIT license.

<!-- markdownlint-disable MD033 -->
<!-- markdownlint-disable MD041 -->

<p align="center">
  <img src="https://raw.githubusercontent.com/rawfeed/assets/refs/heads/main/logo/logo.png" alt="Rawfeed" width="150">
  <br>
  <small>rawfeed-11ty — A raw <a href="https://11ty.dev" target="_blank">11ty</a> theme for minimalists</small>
  <br><br>
  <a href="LICENSE-RAWFEED-ASTRO" target="_blank"><img src="https://img.shields.io/badge/license-CC--BY--4.0-blue" alt="License CC BY 4.0"></a>
  <br>
  <a href="https://github.com/rawfeed/rawfeed-11ty/issues" target="_blank"><img src="https://img.shields.io/github/issues/rawfeed/rawfeed-11ty" alt="GitHub Issues"></a>
  <a href="https://github.com/rawfeed/rawfeed-11ty/pulls" target="_blank"><img src="https://img.shields.io/github/issues-pr/rawfeed/rawfeed-11ty" alt="GitHub Pull Requests"></a>
</p>

# RAWFeed-11ty

RAWFeed-11ty is a static site theme built with Eleventy. It includes a blog, pages, a photo section, multilingual content, feeds, and a command line for site maintenance.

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

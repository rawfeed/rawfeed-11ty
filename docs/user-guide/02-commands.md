# Commands

Run project commands from the site directory. The general form is `npm run rawfeed -- <command> [options]`. The `ai` command accepts its arguments without `--`, for example `npm run rawfeed ai status`.

Run `npm run rawfeed` to display command help. Use `npm run rawfeed -- help <command>` or append `--help` to a command for its options. `serve`, `build`, `preview`, and `eleventy` pass Eleventy options through where supported.

## Development and maintenance

| Command | Purpose |
| --- | --- |
| `install` | Install npm dependencies |
| `serve` | Build and serve the development site on port 4321 |
| `build` | Generate and minify the production site |
| `preview` | Serve the existing `_site/` output |
| `eleventy [options]` | Run Eleventy directly; `eleventy stop` stops this project's servers |
| `test` | Build the site and run Node tests |
| `new [path] [--force]` | Copy the site to a new directory (default `my-site`) |
| `doctor [path]` | Check site settings and generated links |
| `headers [options]` | Generate host security-header configuration |
| `minify` | Minify `_site/` and create optimized image variants |
| `backup [options]` | Create a ZIP backup |
| `clean --cache`, `clean --all` | Remove generated output and caches |
| `clean:cache`, `clean:all` | Short forms of the clean operations |
| `version` | Show the CLI version |

`build` accepts Eleventy output options; the CLI also supports `--destination <dir>`. The default destination is `_site/`.

`new` copies the project to another directory; install dependencies in the copy before using it. `backup` requires the `zip` executable. `headers` supports Netlify/Cloudflare, nginx, and Caddy targets; run its help for the available options.

## Content and sections

| Command | Purpose |
| --- | --- |
| `create:draft`, `create:page`, `create:pixel` | Create content interactively |
| `post:draft` | Move a draft into the published posts directory |
| `post:list` | List posts; supports `--tag`, `--date`, and `--lang` |
| `restore:contact`, `restore:donate`, `restore:licenses`, `restore:resume` | Create an unpublished example page |
| `home:about`, `home:blog` | Select the about or blog home page |
| `blog:enable`, `blog:disable` | Enable or disable the blog |
| `pixels:enable`, `pixels:disable` | Enable or disable the photo section |

Creation commands accept `--lang <code>` and `--ref <ref>`; `-y` skips overwrite confirmation. Set `date=YYYY-MM-DD` before a create command to choose its filename date.

## Languages and translation

`lang:add <code>` prepares a language's content and interface data. `lang:rm <code>` removes it after confirmation; pass `-y` to skip the prompt.

The translation command reads `scripts/templates/SKILL.md` from the project. For interactive use, `npm run rawfeed -- translate --install-skill` copies it to `.claude/skills/rawfeed-translate/SKILL.md` and `.agents/skills/rawfeed-translate/SKILL.md` in the site directory.

Translation instructions include page and post front matter `tags` and `categories`. Translated values containing spaces use YAML double quotes.

The translation commands are `translate`, `blog:translate`, `page:translate`, `pixel:translate`, and `config:translate`. They support `--lang`, `--agent` (`claude`, `codex`, or `opencode`), `--model`, `--effort`, `--ignore`, `--update`, `--dry-run`, and `--yes`. `translate` also accepts `--only posts,pages,pixels,data` and `--install-skill`. Use `npm run rawfeed ai status` to inspect locally available agents. AI translation requires the selected agent to be installed and authenticated.

Examples:

```sh
npm run rawfeed ai status
npm run rawfeed -- blog:translate --lang pt-br --dry-run
npm run rawfeed -- translate --agent codex --only posts,pages
```

## Update the theme

Run `npm run update` from the site root to install the latest stable GitHub release. The updater compares the release with your installed version and local files. It updates project runtime files and configuration, while excluding documentation and test files. For configuration files, it adds newly introduced keys while preserving your existing values and keys you removed. Code changes are merged when possible. A conflict in a managed project file stops the update and reports the conflict.

Preview the file changes without applying them with `npm run update -- --dry-run`. The updater keeps a backup under `tmp/rawfeed-update-backup-*`, including a `changes.json` manifest of changed paths. Run `npm run build` and `npm test` afterward to check the site.

If an older updater stops on a conflict in `docs/` or `tests/`, extract the corrected release into a separate directory, install its dependencies there, and run its updater against the existing site. Pass `--base` only when the installed-version archive is unavailable, using a pristine copy of that version:

```sh
cd /path/to/latest-release
npm ci
node scripts/commands/update.mjs --project /path/to/site --base /path/to/clean-installed-version
```

The `--base` directory must be a pristine copy of the site's installed version. Git must be installed for merging concurrent code edits. The site and release directories must have their matching project name and version in `package.json`.

# Contributing

Each folder under `skills/` is one skill: a `SKILL.md`, optional reference files beside it, and `agents/openai.yaml` for Codex. The npm installer is `lib/installer.mjs`, with `cli/overreact-skills.mjs` as its entry point (not `bin/`: claude.ai refuses plugins with files in `bin/`); it has no dependencies so it runs the same under npm, pnpm, yarn and bun.

## Invariants

Run `npm run check` and `npm test` after every change; they enforce most of these.

- Every skill folder is listed in `.claude-plugin/plugin.json`'s `skills` array and in `README.md`, under **User-invoked** or **Model-invoked**.
- A skill's `name` matches its folder name.
- A skill is user-invoked in every harness or none: `disable-model-invocation: true` in `SKILL.md` pairs with `policy.allow_implicit_invocation: false` in `agents/openai.yaml`.
- User-invoked descriptions are one human-facing line of at most 200 characters. Model-invoked descriptions say "Use when" and name the situations that should trigger them.
- Model-invoked descriptions stay within 2,400 characters in total, because every agent session loads them all. A `SKILL.md` stays within 120 lines; detail moves into linked reference files.
- Every file in a skill is linked from its `SKILL.md`, directly or through a linked file. An unlinked file is never loaded.
- A skill reaches another skill by telling the agent to call the Skill tool with that skill's name, never by linking into another skill's folder. A user-invoked skill can't be reached that way, and a name outside this repo must be listed in `EXTERNAL_SKILLS` in `scripts/check-skills.mjs`.
- `react-review` loads every model-invoked skill, so a new reference skill is added to its list.
- Each rule lives in one skill. When two skills need it, one owns it and the other calls the Skill tool.
- Rules a linter or `tsconfig` enforces belong in `setup-react-project`'s templates, not in the reference skills.
- `package.json`, `.claude-plugin/plugin.json` and `gemini-extension.json` carry the same version, and the package and Gemini extension share a name. Installed plugins update when the version changes.
- After touching a manifest, run `claude plugin validate . --strict`.

## Tests

`npm test` runs four files, in parallel where the machine has the cores, in about a second.

| File | Covers |
| --- | --- |
| `test/cli.test.mjs` | The installer, driven in-process through `main(argv, io)`: installs, updates, `--force`, symlinks, global targets, uninstall, list and argument errors. |
| `test/check.test.mjs` | `checkRepo` and `syncVersion` on small fixture repos. Each case breaks one invariant and expects exactly one problem. |
| `test/skills.test.mjs` | The skills' content: every code example compiles, templates enable the rules the skills promise, the README matches the CLI, and the security helpers and cache example run against real inputs. |
| `test/package.test.mjs` | What `npm pack` ships, and the packed CLI run as a real process. The only file that spawns processes. |

When you change something, the test goes where its behaviour lives:

- A new installer behaviour gets a test through `main`, not a new spawned process.
- A new checker rule gets a fixture case in `check.test.mjs` that breaks only that rule.
- A helper a skill tells people to copy into their code gets executable tests in `skills.test.mjs`, through `loadExample`.
- A bug fix starts with a test that fails before the fix.

`npm run test:coverage` (Node 22 or later) shows lines in `lib/` and `scripts/` that no test reaches.

`node scripts/check-templates.mjs` installs the latest ESLint, typescript-eslint, Next.js and friends into temporary projects, applies the `setup-react-project` templates, and checks that they load, stay quiet on good code and still report each promised rule on bad code. It needs the network and takes about a minute, so it isn't part of `npm test`. Run it after changing a template.

## The site

`site/` holds the landing page and the guidelines page: React rendered to two static HTML files at build time, with its own `package.json`, so the npm package and its dev dependencies stay as they are. It reads the skills and `GUIDELINES.md` from this repo, and its tests fail when a skill is added, removed or renamed without the page following. `site/CLAUDE.md` has the commands and layout; `site/DESIGN.md` has the design rules.

```bash
cd site
npm ci
npm test
npm run build   # writes site/dist
```

## CI

All workflows run on GitHub's standard runners, which are free for public repositories, and need no secrets. Two need a setting each: npm trusted publishing for `release.yml`, and Pages set to deploy from GitHub Actions for `pages.yml` (Settings, Pages, Source).

| Workflow | Runs on | Does |
| --- | --- | --- |
| `check.yml` | Pull requests, pushes to `main` | `npm run check` and `claude plugin validate . --strict` (latest Claude Code), then `npm test` on Linux, macOS and Windows with Node 22 and 24, plus Node 20 on Linux. For the site: lint, typecheck, formatting, tests, build and size budget. |
| `package-managers.yml` | Pull requests and pushes that touch `cli/`, `lib/`, `skills/` or `package.json` | Packs the package and installs it with npm, pnpm, Yarn and Bun on Linux and macOS, as the README says to, then compares both skill folders with `skills/` byte for byte. |
| `templates.yml` | Weekly, and pull requests that touch the templates | `scripts/check-templates.mjs`. A failed scheduled run opens an issue, or comments on the open one. |
| `links.yml` | Weekly, and pull requests that touch Markdown | Checks every Markdown link with lychee. A failed scheduled run opens an issue, or comments on the open one. |
| `pages.yml` | Pushes to `main` that touch `site/`, `skills/` or `GUIDELINES.md` | Tests and builds the site, then deploys it to GitHub Pages. |
| `release.yml` | `v*` tags | Checks, tests and publishes to npm with provenance. A version already on npm is checked but not published again. |
| `github-release.yml` | `v*` tags | Creates a GitHub release with notes generated from merged pull requests. Tags with a hyphen become pre-releases. |

Dependabot (`.github/dependabot.yml`) proposes npm updates (for the package and for the site) and GitHub Actions updates weekly, one grouped pull request each, once a release is at least 7 days old.

Actions are pinned to full commit SHAs with the version in a comment, checkouts don't keep the token (`persist-credentials: false`), and each job gets only the permissions it uses. Keep it that way in new workflows; Dependabot updates the pins. To check a workflow change locally, run [actionlint](https://github.com/rhysd/actionlint) and [zizmor](https://docs.zizmor.sh) (`zizmor --persona=auditor .github/`).

GitHub pauses scheduled workflows after 60 days without repository activity. Re-enable them from the Actions tab.

## Releasing

1. `npm version patch` (or `minor`, `major`). This bumps `package.json`, copies the version into both manifests, commits and tags.
2. `git push --follow-tags`. The release workflow checks, tests and publishes to npm, and a GitHub release with generated notes is created for the tag.

The first release is published by hand with `npm publish` from a logged-in machine, because npm's trusted publishing can only be set up for a package that exists. After that, add the repository as a trusted publisher on npmjs.com (package settings, Trusted publishing, GitHub Actions, workflow `release.yml`), and every tagged release publishes itself. Push the tag of a version you published by hand too (`git tag v0.1.0 && git push origin v0.1.0`): the release workflow sees it is already on npm and skips publishing, and the tag still gets its GitHub release.

The Claude Code and Codex plugins, the Gemini CLI extension and the skills installer read from the GitHub repo, so they pick up a release as soon as it is pushed.

## Writing style

- Keep `SKILL.md` short; move examples and long reference into sibling files the skill links to.
- State the behaviour you want, with the reason. Save prohibitions for hard guardrails.
- No em-dashes in prose.

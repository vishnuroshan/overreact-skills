# Overreact

**React and TypeScript skills for coding agents. So your code doesn't overreact.**

**Website:** [vishnuroshan.github.io/overreact-skills](https://vishnuroshan.github.io/overreact-skills/)

Agent skills for React and TypeScript code that is clean, easy to maintain, readable, and less prone to errors. They follow the open [Agent Skills](https://agentskills.io) format, so they work in Claude Code, Codex, Gemini CLI, Antigravity and other agents that read `SKILL.md`.

Each skill is short, says why its rules matter, and leaves to your linter and `tsconfig` what tools already check. Your project's own `CLAUDE.md` always wins over the skills.

The skills are the short form, sized for an agent's context. The long form, for people, is [GUIDELINES.md](GUIDELINES.md): every rule with its reasoning, and most with an example.

## Quick start

```bash
npx overreact-skills
```

That installs every skill into the current project, for Claude Code (`.claude/skills/`) and for Codex, Gemini CLI and Antigravity (`.agents/skills/`). The same works with every package manager:

```bash
pnpm dlx overreact-skills
yarn dlx overreact-skills
bunx overreact-skills
```

Add `--global` to install for every project on your machine. Run it again to update. See [all installer options](#installer-options).

Yarn 4 waits 24 hours before it will install a newly published version, as protection against compromised releases. Right after a release, `yarn dlx` installs the previous version, or none for a brand-new package.

## The skills

### User-invoked

You run these by name. They stay out of the agent's context until you do.

| Skill | What it does |
| --- | --- |
| [`react-review`](skills/react-review/SKILL.md) | Reviews a diff against your project's standards and the skills below, after running your lint, typecheck and tests. Reports findings by severity with file, rule, risk and fix. |
| [`setup-react-project`](skills/setup-react-project/SKILL.md) | Aligns a Vite or Next.js project's tooling with the conventions: `tsconfig`, ESLint, Prettier, React Compiler, Vitest and MSW, a bundle budget, and a `CLAUDE.md`. Asks before installing anything. |

### Model-invoked

The agent reaches for these on its own when the work calls for them. You can also run them by name.

| Skill | Covers |
| --- | --- |
| [`react-components`](skills/react-components/SKILL.md) | Components, composition, hooks and effects, where state lives, React Compiler, feature structure, reuse, readability |
| [`typescript-modeling`](skills/typescript-modeling/SKILL.md) | Discriminated unions, API vs domain types, narrowing over assertions, return types, classes, promises |
| [`nextjs-boundaries`](skills/nextjs-boundaries/SKILL.md) | Server Components by default, `'use client'` at the leaves, what crosses to the browser, Server Action auth, hydration |
| [`frontend-data`](skills/frontend-data/SKILL.md) | Fetch helpers, TanStack Query, Zod at boundaries, env vars, forms, URL and redirect safety, tokens, long-lived resources |
| [`accessible-ui`](skills/accessible-ui/SKILL.md) | Semantics, labels, keyboard, contrast, localisation with react-i18next, styling defaults |
| [`frontend-testing`](skills/frontend-testing/SKILL.md) | What to test, testing through the interface, queries by role, MSW at the network boundary, deterministic tests |

They work well alongside Matt Pocock's [skills](https://github.com/mattpocock/skills): when `codebase-design` and `tdd` are installed, these skills defer to them for design vocabulary and the red-green loop.

## Other ways to install

Pick one route per agent. Installing the same skills twice gives the agent duplicate copies.

<details open>
<summary><strong>Claude Code plugin</strong> (updates itself)</summary>

```bash
claude plugin marketplace add vishnuroshan/overreact-skills
claude plugin install overreact@vishnuroshan
```

Inside a session, run `/plugin marketplace add vishnuroshan/overreact-skills`, then `/plugin install overreact@vishnuroshan`. Plugin skills carry the plugin name as a prefix: `/overreact:react-review`.

</details>

<details>
<summary><strong>Codex plugin</strong> (updates itself)</summary>

```bash
codex plugin marketplace add vishnuroshan/overreact-skills
codex plugin add overreact@vishnuroshan
```

Codex reads the same `.claude-plugin/` manifests. Each skill's `agents/openai.yaml` sets its display name, and keeps the user-invoked skills out of automatic use.

</details>

<details>
<summary><strong>Gemini CLI extension</strong></summary>

```bash
gemini extensions install https://github.com/vishnuroshan/overreact-skills
```

</details>

<details>
<summary><strong>Any agent, with the skills installer</strong></summary>

```bash
npx skills@latest add vishnuroshan/overreact-skills
```

It asks which agent to install for.

</details>

<details>
<summary><strong>By hand</strong></summary>

Copy the folders under `skills/` into the agent's skills folder:

| Agent | This project | Every project |
| --- | --- | --- |
| Claude Code | `.claude/skills/` | `~/.claude/skills/` |
| Codex | `.agents/skills/` | `~/.agents/skills/` |
| Gemini CLI | `.agents/skills/` | `~/.agents/skills/` |
| Antigravity | `.agents/skills/` | `~/.gemini/config/skills/` |

</details>

`disable-model-invocation` is a Claude Code field. Agents that don't support it may offer `react-review` and `setup-react-project` automatically; their descriptions are written for people, so they rarely match a task by accident.

## Installer options

```text
npx overreact-skills [install] [options]   Install or update the skills
npx overreact-skills uninstall [options]   Remove skills this tool installed
npx overreact-skills list [options]        Show the skills and where they are installed

-a, --agent <name>   claude, codex, gemini, antigravity or all (repeat or comma-separate)
-g, --global         Install for every project on this machine
-s, --skill <name>   Only these skills (repeat or comma-separate)
    --force          Replace a same-named skill that this tool did not install
    --dry-run        Show what would change without changing anything
```

The installer marks each skill folder it writes, so updates and `uninstall` touch only its own skills. A skill of yours with the same name is left alone unless you pass `--force`. Requires Node.js 20 or later.

## Using them

1. Run `setup-react-project` once in a project (`/overreact:setup-react-project` with the Claude Code plugin). It proposes a plan and waits for your approval.
2. Work as usual. The model-invoked skills load when you write components, types, data code, UI or tests.
3. Before merging, run `react-review`, optionally with a branch or commit to compare against.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) for how the repo is organised, the checks every change passes, and how releases work.

## License

[MIT](LICENSE)

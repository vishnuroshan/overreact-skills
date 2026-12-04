---
name: react-review
description: Review a React, TypeScript or Next.js diff against the frontend conventions and the project's own standards.
disable-model-invocation: true
argument-hint: "[fixed point: branch, commit or tag; defaults to the merge-base with main]"
---

Review the frontend changes between `HEAD` and a fixed point, against the project's documented standards and the Overreact reference skills. Report findings; leave the code unchanged unless the user asks for fixes.

## 1. Pin the diff

Use the fixed point the user gave (a branch, commit, tag or `HEAD~N`). When they gave none, use the merge-base with the default branch (`main`, else `master`).

Confirm it resolves (`git rev-parse <fixed-point>`), then capture `git diff <fixed-point>...HEAD` and the commit list (`git log <fixed-point>..HEAD --oneline`). Include uncommitted changes (`git diff HEAD`) when the user is reviewing work in progress. An empty diff or a bad ref stops here with a message to the user.

**Done when** you hold the diff and the list of changed files.

## 2. Gather the standards

1. Read the project's own standards: `CLAUDE.md`, `AGENTS.md`, `CONTRIBUTING.md`, ADRs, a glossary, and any coding-standards document. **The project overrides the skills**: where it documents a different choice, follow the project and skip the conflicting skill rule.
2. Call the Skill tool once for each reference skill the diff touches:
   - "react-components" for any `.tsx`/`.jsx` file, hook, store or context
   - "typescript-modeling" for any TypeScript change
   - "nextjs-boundaries" when the project uses Next.js and the diff touches `app/`, `'use client'`, Server Actions or route handlers
   - "frontend-data" for API calls, queries, forms, validation, env, auth, redirects or caches
   - "accessible-ui" for rendered UI, user-facing text or styling
   - "frontend-testing" for test files, or logic changed without a test

**Done when** every reference skill matching the diff is loaded and the project's own standards are read.

## 3. Let the tools speak first

Run the project's own checks from `package.json` scripts (lint, typecheck, tests) when they exist and run without network access or secrets. Report their failures as they are, grouped under **Tooling**. Leave out of the manual review whatever the tools already enforce, so findings focus on judgement the tools can't make.

## 4. Review

Read every changed frontend file in full, not only the hunks: a rule about where state lives or what crosses the server boundary needs the surrounding code. Check each change against the loaded rules.

For each finding, record:

- **Where**: `path:line`
- **Rule**: the skill and rule it rests on, or the project document
- **Why it matters**: one sentence about the concrete risk in this code
- **Fix**: the smallest change that resolves it

Each finding is a judgement about this code, so name the risk in its context. A rule with a stated exception ("unless…", "only when…") is a finding only when the exception doesn't apply.

Two cases keep the report focused on the change:

- A problem in surrounding code the diff didn't touch goes under **Already there**, unless the change depends on it (a permission the new UI assumes the backend enforces belongs in the main sections).
- A convention the project hasn't adopted at all (no i18n setup, no test runner) is one finding about the project, not one per line.

**Done when** every changed frontend file has been read and checked against every loaded rule that applies to it.

## 5. Report

```markdown
## Review: <fixed point>..HEAD (<n> files)

### Tooling
<failures from lint, typecheck and tests, or "All checks pass">

### Fix before merging
<findings that cause bugs, security holes, data leaks, inaccessible UI or broken builds>

### Worth changing
<findings that make the code harder to read, test or change>

### Consider
<optional improvements>

### Already there
<problems in untouched surrounding code, one line each>

### Done well
<one or two things the change gets right, when there are any>
```

Order findings by severity, then by file. When a section has nothing, write "None". End with one line offering to apply the fixes.

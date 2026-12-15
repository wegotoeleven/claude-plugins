---
name: repo-forge
description: Set up a git repository for GitHub in one pass. Adds a LICENSE chosen for what the user needs, writes or extends .gitignore for the project's stack, has readme-forge and agents-forge write the docs, and optionally adds the GitHub remote. Use when the user asks to "set up this repo", "prepare this repo for GitHub", "add a license", "which license should I use", "add a gitignore", or "get this repo ready to publish".
user-invocable: true
argument-hint: "[repo-path] [license, e.g. mit | apache-2.0 | gpl-3.0 | none]"
allowed-tools:
  - Bash(curl -fsS https://api.github.com/*)
  - Bash(curl -fsS https://raw.githubusercontent.com/github/gitignore/*)
  - Bash(git *)
  - Read
  - Write
  - Edit
  - Glob
  - Grep
  - Skill
  - AskUserQuestion
---

# repo-forge

Get a repository ready for GitHub. Work in the repository at the path given in args, or the current working directory. Run the steps in order. A step whose result already exists isn't skipped silently: report it, and change it only as described in that step.

**Guiding rule:** each file is owned by one place.
- This skill writes `LICENSE` and `.gitignore`.
- readme-forge writes `README.md`.
- agents-forge writes `AGENTS.md`.

Never write the README or AGENTS.md here.

## 1. Discovery

Gather these before changing anything, using parallel reads:

- **Git state.**
  - Run `git rev-parse --show-toplevel`. If the folder isn't a repository, ask before running `git init -b main`.
  - Run `git status --short` and `git remote -v`.
- **Stack.** Look for manifests and lockfiles: `pyproject.toml`, `package.json`, `go.mod`, `Cargo.toml`, `Gemfile`, `composer.json`, `*.csproj`, `Dockerfile`, `docker-compose.yml`, `*.tf`, `*.sh`. A repository can have more than one stack.
- **Existing files.** Read `LICENSE*`, `COPYING*`, `.gitignore`, `README.md`, `AGENTS.md` and `CLAUDE.md` if they exist.
- **Copyright holder.** Choose a name in this order:
  1. the `author` name in a manifest in the repository;
  2. the `owner` part of the GitHub remote, such as `wegotoeleven` in `git@github.com:wegotoeleven/repo.git`;
  3. `git config user.name`.

  Confirm the name with the user in step 2's question. Use a name only, never an email address.

## 2. License

If the user named a license, use it. If they didn't, and the repository has none, ask with AskUserQuestion. Phrase the options by what the user needs, with the license as the label:

| Option | When it fits |
| --- | --- |
| **MIT** (recommended for small tools and personal projects) | Anyone may use, change and share it, including in closed-source work, as long as they keep the notice. |
| **Apache-2.0** | Like MIT, plus an explicit patent grant. A common choice for larger projects or ones that companies will use. |
| **GPL-3.0** | Anyone who shares a changed version must share its source under the GPL too. |
| **None** | All rights reserved. Fits private or work repositories. Others have no right to use the code. |

Through "Other" the user can name any license in GitHub's list: `agpl-3.0`, `bsd-2-clause`, `bsd-3-clause`, `bsl-1.0`, `cc0-1.0`, `epl-2.0`, `gpl-2.0`, `lgpl-2.1`, `mpl-2.0` or `unlicense`.

If a license file already exists, report which license it is. Replace it only if the user explicitly asks for a different one, and show the change first.

To write the license (skip this for **None**):

1. Fetch the text. This is GitHub's public license API, which needs no login:
   ```bash
   curl -fsS https://api.github.com/licenses/<key>
   ```
   The `body` field is the text, and `spdx_id` is the identifier for manifests.
2. Fill in the placeholders the text has. MIT and BSD use `[year]` and `[fullname]`; Apache-2.0's appendix uses `[yyyy]` and `[name of copyright owner]`. Use the current year and the copyright holder. Leave any other bracketed text as it is.
3. Write the result to `LICENSE` at the root of the repository.
4. Set the license in each manifest that has a field for it, without changing anything else:
   - `pyproject.toml`: `license = "<SPDX id>"` under `[project]`.
   - `package.json`: `"license": "<SPDX id>"`.
   - `Cargo.toml`: `license = "<SPDX id>"` under `[package]`.

For **None**, write no file. Tell the user that GitHub treats a public repository without a license as all rights reserved.

## 3. .gitignore

1. For each stack found in step 1, fetch GitHub's template:
   ```bash
   curl -fsS https://api.github.com/gitignore/templates/<Name>
   ```
   Names are case-sensitive: `Python`, `Node`, `Go`, `Rust`, `Ruby`, `Terraform`, `VisualStudio`. The `source` field holds the text.
2. Always include `macOS` as well. Add `Linux` or `Windows` only if the repository shows signs of them. These are operating-system templates, and the API doesn't serve them. Fetch them as plain text from GitHub's template repository instead:
   ```bash
   curl -fsS https://raw.githubusercontent.com/github/gitignore/main/Global/<Name>.gitignore
   ```
3. Treat a missing template as a normal case: shell scripts and Dockerfiles have none. Skip it.
4. If there's no `.gitignore`, write one from the templates. Put each template under a `# <Name>` heading, and add a final section with anything specific to this repository, such as `.env`.
5. If a `.gitignore` already exists, keep every line of it. Append only patterns that aren't already present, under a `# Added by repo-forge` heading, and show the user what you added.
6. Check that nothing already tracked would be ignored, using `git ls-files -ci --exclude-standard`. If anything would be, list it and leave it as it is; don't remove anything from git.

## 4. Docs

Run readme-forge, then agents-forge, using the Skill tool. Pass each one the repository path. Each skill shows its own diff and asks before replacing an existing file. Their output must agree with step 2: the README's License section names the license in `LICENSE`, or "No license is specified." for **None**.

## 5. Remote (optional)

If `git remote -v` is empty, ask whether to add the GitHub remote. Use SSH, `git@github.com:<owner>/<repo>.git`, unless the user's other remotes use HTTPS. Then run:

```bash
git remote add origin <url>
git config branch.<branch>.remote origin
git config branch.<branch>.merge refs/heads/<branch>
```

Don't create the GitHub repository or push. That's for the user to do. If they created the repository on GitHub with a README or license, warn them that the first push will be rejected until the two histories are merged.

## 6. Report

Give one line per file: `LICENSE`, `.gitignore`, `README.md`, `AGENTS.md`, plus the remote. For each, say whether it was created, changed, already present or skipped.

If `gh` isn't installed, add a suggested GitHub description, under 350 characters, and five to eight topics for the user to paste into the repository's settings. If `gh` is installed, offer to set them with `gh repo edit --description … --add-topic …`.

Don't commit. Suggest a commit only once the user has reviewed the changes.

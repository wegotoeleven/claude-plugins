# claude-plugins

A personal Claude Code plugin marketplace of skills for Claude Code quality-of-life, repository documentation, and blog publishing.

## What is this?

This repository is a Claude Code plugin marketplace, registered at `.claude-plugin/marketplace.json`. It bundles four plugins. The first three are sets of skills; the last is a mod, which changes the Claude Code interface:

- **cc-plus** — quality-of-life enhancements for Claude Code itself: re-explaining a response in plain terms.
- **repo-kit** — skills for fleshing out and maintaining git repositories: setting a repository up for GitHub with a license and `.gitignore`, generating `README.md` and `AGENTS.md` files, and tidying bash scripts to a house style.
- **blog-kit** — turns rough notes into a finished blog post and publishes it to a Hugo blog repo.
- **statusline** — a status line showing the model, context use, and rate limits.

## Why does it exist?

To package a set of personal Claude Code workflows as installable plugins, rather than keeping them as one-off prompts or scattered scripts.

## How do I install it?

Prerequisites:

- [Claude Code](https://claude.ai/code) CLI installed and authenticated.
- Git to clone the marketplace.

Clone the repository and start Claude Code:

```bash
git clone https://github.com/wegotoeleven/claude-plugins.git
cd claude-plugins
claude
```

Inside Claude Code, register the local marketplace and install the plugins you need:

```text
/plugin marketplace add .
/plugin install cc-plus@wegotoeleven-claude-plugins
/plugin install repo-kit@wegotoeleven-claude-plugins
/plugin install blog-kit@wegotoeleven-claude-plugins
/plugin install statusline@wegotoeleven-claude-plugins
/reload-plugins
```

Alternatively, register the remote marketplace with the following Claude Code command, then use the same install commands above:

```text
/plugin marketplace add https://github.com/wegotoeleven/claude-plugins.git
```

See the [Claude Code marketplace documentation](https://code.claude.com/docs/en/plugin-marketplaces) for installation details.

## How do I run it?

Start Claude Code in the project you want to work on, then invoke a skill from the examples below:

```bash
claude
```

There is no separate build step or service to start. Slash commands run inside Claude Code, not in your shell.

## How do I use it?

Each skill is invoked as a slash command scoped to its plugin, e.g. `/<plugin>:<skill>`.

### cc-plus

| Skill | Description |
|---|---|
| `hol-up` | Re-explain the last response in plain terms, optionally tailored to a named audience |

```text
/cc-plus:hol-up
/cc-plus:hol-up for my manager
```

### repo-kit

| Skill | Description |
|---|---|
| `agents-forge` | Generates an `AGENTS.md` with operational instructions for AI coding agents |
| `bash-tidy` | Refactors a bash script to conform to a house style guide based on the Google Shell Style Guide |
| `readme-forge` | Analyses a git repository and writes a `README.md` that conforms to common GitHub conventions |
| `repo-forge` | Sets a repository up for GitHub: a `LICENSE` chosen for what you need, a `.gitignore` for its stack, the README and AGENTS.md (through the two forge skills), and optionally the remote |

```text
/repo-kit:agents-forge
/repo-kit:agents-forge path/to/repo
/repo-kit:bash-tidy path/to/script.sh
/repo-kit:readme-forge
/repo-kit:readme-forge path/to/repo
/repo-kit:repo-forge
/repo-kit:repo-forge path/to/repo mit
```

### blog-kit

| Skill | Description |
|---|---|
| `write-post` | Turns rough notes, a rant, or dictated input into a polished post in the user's voice and commits it to a Hugo blog repo |

```text
/blog-kit:write-post path/to/notes.txt
```

`write-post` targets the author's `wegotoeleven/blog` repository and requires Git access to it. It asks for approval before committing and pushing to `main`, which triggers deployment. Hugo is optional for local build verification.

### statusline

Draws a line under the prompt, with no command to run and no `statusLine` setting needed:

```text
Opus 5.6 (200k context) | [████░░░░░░] 42% | [████████░░] 5h  [██████░░░░] 7d
```

- On a narrow terminal, such as a phone in portrait, it drops the context size and shortens the bars, then swaps the bars for coloured percentages.
- The context bar turns amber at 50% and red at 75%.
- The 5-hour and 7-day bars are coloured by pace: how far usage is ahead of the time elapsed in that window. At 95% or more they are always red. They are hidden when Claude Code reports no rate limits.

It draws in the terminal only, and was tested on Claude Code 2.1.358. Output from an existing `statusLine` command still shows beneath it.

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.

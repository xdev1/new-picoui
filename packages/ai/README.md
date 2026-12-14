# ai

Project-independent instructions for AI agents: plain Markdown, for any AI tool.

## Layout

- `instructions/common/`: for every project.
  - `general.md`: language, the `src/` trees, file names, docs, dependencies, generated files.
  - `typescript.md`: types, exports, imports, constants, "not set" values.
  - `versioning.md`: version numbers, pre-releases, git tags and the release message.
- `instructions/frontend/`: for frontend code.
  - `general.md`: browsers and builds, one name per component.
  - `css.md`: custom properties, themes, BEM, CSS rules.
  - `i18n.md`: texts, with or without an i18n library; the adapter's types (the master, copied into each package).
  - `design-language.md`: the look of demo pages, its rules (read it when needed, not imported); its master in
    `design-language/` (`design-language.css`; each demo's `ui.css` takes only the parts it uses; `demo.html`, every
    class and token on one page).
  - `react.md`: components, props, peer dependencies.
  - `custom-elements.md`: tags, names and property values of custom elements.
- `instructions/backend/`: for backend code (none yet).

## Rules for these files

- No imports of any kind: each file stands on its own.
- No names of a specific repository or project; examples are neutral.
- One topic per file, so a project picks only what fits.
- English.

## Usage

- A project's instruction file is `AGENTS.md` (read by most coding agents); beside it a `CLAUDE.md` with only the line
  `@AGENTS.md`, for Claude Code.
- In `AGENTS.md`, the fitting files of these instructions, each in two forms: a sentence that tells the agent to read
  them (for agents without imports), and the paths as imports, one per line, bare (not in backticks), relative to the
  file (Claude Code and Gemini CLI read them in):
  ```md
  Read these general rules before changing anything here; they apply to this package:

  @../../ai/instructions/common/general.md
  @../../ai/instructions/frontend/css.md
  ```
- A project's own rules stay in its own `AGENTS.md`, on top of these.

## Copying

`packages/ai` is always copied along with any package that refers to it, so the paths keep working.

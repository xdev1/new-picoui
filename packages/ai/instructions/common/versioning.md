# Versioning conventions

- Versions follow Semantic Versioning: `MAJOR.MINOR.PATCH` (`1.2.124`).
  - The version in `package.json` has no `v`: `"version": "1.2.124"`.
  - The git tag is the version with a `v` and nothing else between: `v1.2.124` (not `v.1.2.124`, not `1.2.124`).
- Between releases the version is the next one with `-SNAPSHOT` (`1.2.125-SNAPSHOT`): work in progress, never tagged.
- A pre-release has a label and a number after a dash: `v1.2.125-beta.1`, `v1.2.125-beta.2`, `v1.2.125-rc.1`.
  - Always with a number, also for the first: SemVer compares the parts numerically (`beta.2` before `beta.10`), and a
    bare `-beta` cannot be followed by a second one.
  - The labels in their order: `alpha`, `beta`, `rc`; then the release itself (`v1.2.125`).
- A tag is annotated, with the release's message: `git tag -a v1.2.124 -m "Release v1.2.124: some info"` (`-a`: a tag
  object with the tagger, the date and the message; `-m`: that message).
- The message of the tag and of the release commit: `Release v1.2.124`, optionally followed by a colon and a short
  note: `Release v1.2.124: the upload field, faster tables`.
- A tag is never moved or reused: a wrong release gets the next version.
- A release, in this order:
  1. The version without `-SNAPSHOT` (`1.2.124-SNAPSHOT` becomes `1.2.124`), and the project's own steps of a release
     (named in its instructions).
  2. One commit, `Release v1.2.124`, tagged: `git tag -a v1.2.124 -m "Release v1.2.124"`.
  3. The next version with `-SNAPSHOT` (`1.2.125-SNAPSHOT`), a commit of its own: `Start v1.2.125-SNAPSHOT`.

# On It: Agent Instructions

Read **WORK-SPLIT.md** before any task. It decides who builds what.

- Freebuff (and any other non-Claude-Code agent): build everything the user does not
  see. Do not touch UI. When a visible part has no design, stop and write a Handoff Note.
- Claude Code: build only what the user sees, only from the Claude Design HTML in `design/`.

Project rules for everyone are in **CLAUDE.md** (audit first, one commit per item, tests,
preview-only testing, migration safety). Read it too.

## Code map (Graphify, optional)

A local map of this repo that answers "where is X" and "what uses X" without opening whole files.
If the `graphify` command is not installed, skip this section and search normally.

- Build or refresh it: `graphify update .` (seconds, no AI calls). Output goes to `graphify-out/`, which is git-ignored. Never commit it.
- Before opening a large file: `graphify outline <file>`, then read only the lines you need.
- Exact lookups: `graphify def NAME`, `graphify callers NAME`, `graphify importers <file>`, `graphify tests NAME`.
- Avoid `graphify query "<question>"` for broad questions. Its answers here were long and noisy; use `rg`.
- The map can be stale or miss a link. The code is the truth: confirm in the file before editing.

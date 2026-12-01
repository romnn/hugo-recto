# 10. illumine's default terminal theme

**Status:** accepted · **Date:** 2026-12-01 · supersedes how `code.css` carries the terminal colors
of [ADR 4](0004-ayu-light-and-github-dark-high-contrast-for-terminals.md)

## Context

ADR 4 chose Ayu Light with a deeper red and yellow, and GitHub Dark High Contrast, for terminal
sessions, and wrote the four changed colors as a block after illumine's output in `code.css`.
The palette then lived only in recto, so a site's README screenshots, which ghost-shot renders,
named Ghostty themes of their own and looked different from the site's sessions in the light theme.

## Decision

- The palette is `default`, a terminal theme built into illumine and ghost-shot, and the default of
  both: its light variant is ADR 4's Ayu Light with a deeper red and yellow, its dark variant
  GitHub Dark High Contrast.
- `assets/recto/code.css` is `illumine css carbon-light carbonfox`, followed only by ADR 7's code
  background block.
- A site renders its terminal screenshots with ghost-shot's `default` theme, and they match
  its sessions.

Theme files in recto, which a site's screenshot script would find through its Hugo module, were the
alternative; they kept the palette in one place too, but cost every site a lookup that a shared
default does not need.

## Consequences

- recto, illumine and ghost-shot show a session in the same colors, and the palette has one owner,
  the tools.
- A change to the palette is a change to the tools' default, released by them; recto takes it by
  regenerating `code.css`.

## References

- `assets/recto/code.css`.
- illumine's and ghost-shot's `default` terminal theme: https://github.com/romnn/illumine and
  https://github.com/romnn/ghost-shot.

# 8. Wrapped shell lines break between tokens

**Status:** superseded by [ADR 9](0009-shell-sessions-scroll-like-other-code.md) · **Date:** 2026-12-01 · supersedes where a line breaks in
[ADR 6](0006-shell-sessions-and-commands-wrap-like-a-terminal.md)

## Context

A `console` block and a command row wrap a long line ([ADR 6](0006-shell-sessions-and-commands-wrap-like-a-terminal.md)) with `overflow-wrap: anywhere` as the last resort.
The browser still breaks a line wherever the line-breaking rules allow, and a hyphen is such a place, so on a 390px phone `bumpversion --dry-run --verbose patch` wrapped as `--dry-run --` and `verbose patch`, which reads as a `--` argument and a word, not as the `--verbose` flag.
Paths, target triples such as `x86_64-unknown-linux-gnu` and output such as `(-before|+after):` broke the same way.
No CSS property turns the hyphen's break off; inline code in prose solved it by making each code without spaces an inline block (`.prose .token`), which the page's text gets from `recto/content.html`.
A code block's text is not there at build time in its final shape: illumine replaces everything inside `<code>` after Hugo.

## Decision

- A wrapping line breaks between its tokens, the runs without spaces, and inside a token only when it is longer than a row.
- recto.js wraps each such run of a wrapping block, in illumine's highlighted output, in a `.token` span: an inline block no wider than a further row (`calc(100% - 8ch)`).
- The render hook marks the blocks that wrap with `code--wrap`, so the stylesheet and the script name them the same way.

Breaking at the column with `word-break: break-all`, as a terminal does, was the CSS-only alternative; it cuts flags and words at any letter, which reads worse than the hyphen break it replaces.

## Consequences

- A flag, a path or a `key=value` stays on one row, and a reader copying a command by eye sees it as written.
- A token longer than a row, such as a long URL, takes its rows to itself, so the word after it starts a new row rather than following on its last one.
- Without JavaScript a wrapping line breaks as before, at hyphens too.
- The search preview's code blocks, built from the search index after the page loads, are not split into tokens and still break at hyphens.

## References

- `assets/recto/recto.js`: the loop over `.code--wrap code`.
- `assets/recto/recto.css`: `.code--wrap .code__body` and `.code--wrap .token`.
- `layouts/_markup/render-codeblock.html`: `$wrap`.

# 9. Shell sessions scroll like other code

**Status:** accepted · **Date:** 2026-12-01 · supersedes [ADR 6](0006-shell-sessions-and-commands-wrap-like-a-terminal.md),
[ADR 8](0008-wrapped-shell-lines-break-between-tokens.md) and the wrapping of a long command in
[ADR 5](0005-one-line-shell-blocks-as-command-rows.md)

## Context

A `console` block and a command row wrapped a line too long for them, its further rows hanging eight characters in ([ADR 6](0006-shell-sessions-and-commands-wrap-like-a-terminal.md)), and recto.js split each wrapping line into tokens so it broke between them rather than at a hyphen ([ADR 8](0008-wrapped-shell-lines-break-between-tokens.md)).
Each step fixed what the one before broke, and the next break was already there: output laid out in columns, such as cargo-fc's summary of `WARN` and `FAIL` rows indented under `Finished`, wrapped into its own columns, since a wrapped row hangs from the block's edge rather than from its line, and on a 390px phone most of its rows took two or three rows.

Terminal output is laid out in fixed columns: tables, aligned values, right-aligned verbs such as Cargo's `   Compiling`, and indentation that shows what belongs to what.
Reflowing it fights that layout however the rows hang, and every repair adds a rule that the next kind of output can break.

## Decision

- A `console` block and a command row keep one row per line, as the terminal printed it, and scroll sideways when a line is wider than the block, like every other code block.
- The site's default line numbers still leave `console` blocks out, since a session's line numbers mean nothing.

## Consequences

- A session keeps its columns at every width, and a block with marked lines needs no exception.
- A line wider than the block, such as a long hint after an error, is read by scrolling; an author keeps a session within the block's width where every line must be read at a glance, for example by breaking a long command with `\` or capturing output at a narrower terminal width.
- On a phone most sessions scroll, as other code does.

## References

- `assets/recto/recto.css`: `.code pre`.
- `layouts/_markup/render-codeblock.html`: `$lineNumbers`.

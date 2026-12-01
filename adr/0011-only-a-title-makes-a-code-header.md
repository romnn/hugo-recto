# 11. Only a title makes a code block's header

**Status:** accepted · **Date:** 2026-12-01 · supersedes the terminal header of [ADR 5](0005-one-line-shell-blocks-as-command-rows.md)

## Context

A multi-line `sh`, `bash`, `shell` or `console` block without a `title` had a header: a terminal glyph and the word "Terminal" above the code.
It told the reader nothing: a `$` prompt and shell highlighting already say that a block is a shell session, and on a page of sessions the bar repeated itself above every one, taking a row of height each time.

## Decision

- A code block has a header only when it has a `title`, such as a file name or path, or a caption that says something the code does not, such as which shell or which machine a session runs on.
- A shell block without a title looks like any other untitled block, with its copy button over its corner; a one-line one stays a command row (ADR 5).
- The copy rule of `console` blocks is unchanged: copying a session copies its commands, without prompts or output.

## Consequences

- Pages of sessions are shorter and quieter, and a header, where there is one, says something.
- A site that wants a label on a session writes it as the block's `title`.

## References

- `layouts/_markup/render-codeblock.html`: `$header`.
- `assets/recto/recto.css`: `.code__header`.
